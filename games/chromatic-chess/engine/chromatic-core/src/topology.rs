/// Board topology abstraction enabling rectangular boards (5x5..16x16)
/// and hexagonal boards (Gliński radius 5 = 91 hexes, Mini-Hex radius 4 = 61 hexes)
/// backed by the same 256-bit Bitboard and Alpha-Beta search engine.
pub trait Topology {
    fn width(&self) -> u8;
    fn height(&self) -> u8;
    fn num_squares(&self) -> usize;
    fn sq_index(&self, file: i16, rank: i16) -> Option<u8>;
    fn coords(&self, sq: u8) -> (u8, u8);
    fn step(&self, sq: u8, df: i16, dr: i16) -> Option<u8>;
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct RectGrid {
    pub width: u8,
    pub height: u8,
}

impl RectGrid {
    pub fn new(width: u8, height: u8) -> Self {
        let w = width.clamp(5, 16);
        let h = height.clamp(5, 16);
        debug_assert!((w as usize) * (h as usize) <= 256);
        Self { width: w, height: h }
    }
}

impl Topology for RectGrid {
    #[inline]
    fn width(&self) -> u8 {
        self.width
    }

    #[inline]
    fn height(&self) -> u8 {
        self.height
    }

    #[inline]
    fn num_squares(&self) -> usize {
        (self.width as usize) * (self.height as usize)
    }

    #[inline]
    fn sq_index(&self, file: i16, rank: i16) -> Option<u8> {
        if file >= 0 && rank >= 0 && file < self.width as i16 && rank < self.height as i16 {
            Some((rank as u8) * self.width + (file as u8))
        } else {
            None
        }
    }

    #[inline]
    fn coords(&self, sq: u8) -> (u8, u8) {
        (sq % self.width, sq / self.width)
    }

    #[inline]
    fn step(&self, sq: u8, df: i16, dr: i16) -> Option<u8> {
        let (f, r) = self.coords(sq);
        self.sq_index(f as i16 + df, r as i16 + dr)
    }
}

/// Flat-topped axial Hexagonal Grid (`|q| <= R`, `|r| <= R`, `|q + r| <= R`).
/// For Gliński's Hexagonal Chess: `radius = 5` -> 91 hex cells, 11 vertical files `q = -5..=5`.
/// `+r` points North (White forward); `(q - r).rem_euclid(3)` gives the 3-color tiling.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct HexGrid {
    pub radius: u8,
    pub coords: Vec<(i8, i8)>,
    lookup: [[Option<u8>; 15]; 15], // offset by +7 for q,r in [-7..=7]
}

pub const HEX_ORTHO_DIRS: [(i8, i8); 6] = [
    (0, 1),   // N
    (1, 0),   // NE
    (1, -1),  // SE
    (0, -1),  // S
    (-1, 0),  // SW
    (-1, 1),  // NW
];

pub const HEX_DIAG_DIRS: [(i8, i8); 6] = [
    (1, 1),   // NNE
    (2, -1),  // E
    (1, -2),  // SSE
    (-1, -1), // SSW
    (-2, 1),  // W
    (-1, 2),  // NNW
];

pub const HEX_KNIGHT_DIRS: [(i8, i8); 12] = [
    (1, 2), (2, 1), (3, -1), (3, -2), (2, -3), (1, -3),
    (-1, -2), (-2, -1), (-3, 1), (-3, 2), (-2, 3), (-1, 3),
];

impl HexGrid {
    pub fn new(radius: u8) -> Self {
        let r_max = radius.clamp(3, 6) as i8;
        let mut coords = Vec::with_capacity(91);
        let mut lookup = [[None; 15]; 15];

        // Order by file q (-R..=R), then rank r bottom-to-top
        for q in -r_max..=r_max {
            let r_lo = (-r_max).max(-q - r_max);
            let r_hi = r_max.min(-q + r_max);
            for r in r_lo..=r_hi {
                let idx = coords.len() as u8;
                coords.push((q, r));
                lookup[(q + 7) as usize][(r + 7) as usize] = Some(idx);
            }
        }
        Self { radius: r_max as u8, coords, lookup }
    }

    #[inline]
    pub fn num_squares(&self) -> usize {
        self.coords.len()
    }

    #[inline]
    pub fn sq_from_qr(&self, q: i8, r: i8) -> Option<u8> {
        let qi = q as i16 + 7;
        let ri = r as i16 + 7;
        if (0..15).contains(&qi) && (0..15).contains(&ri) {
            self.lookup[qi as usize][ri as usize]
        } else {
            None
        }
    }

    #[inline]
    pub fn qr(&self, sq: u8) -> (i8, i8) {
        self.coords[sq as usize]
    }

    #[inline]
    pub fn step_qr(&self, sq: u8, dq: i8, dr: i8) -> Option<u8> {
        let (q, r) = self.qr(sq);
        self.sq_from_qr(q + dq, r + dr)
    }

    /// 3-color tiling index in `0..=2` (preserved by all diagonal moves).
    #[inline]
    pub fn color_index(q: i8, r: i8) -> u8 {
        (q as i16 - r as i16).rem_euclid(3) as u8
    }

    /// Visual file index `0..=2*R` and 1-based vertical rank along that file.
    #[inline]
    pub fn file_rank(&self, sq: u8) -> (u8, u8) {
        let (q, r) = self.qr(sq);
        let rm = self.radius as i8;
        let r_lo = (-rm).max(-q - rm);
        let file = (q + rm) as u8;
        let rank = (r - r_lo) as u8; // 0-based from bottom of file
        (file, rank)
    }

    #[inline]
    pub fn sq_from_file_rank(&self, file: u8, rank: u8) -> Option<u8> {
        let rm = self.radius as i8;
        let q = file as i8 - rm;
        if q < -rm || q > rm {
            return None;
        }
        let r_lo = (-rm).max(-q - rm);
        let r = r_lo + rank as i8;
        self.sq_from_qr(q, r)
    }

    /// Normalized vertical advancement in `[0.0, 1.0]` for evaluation heuristics.
    #[inline]
    pub fn norm_y(&self, sq: u8) -> f32 {
        let (q, r) = self.qr(sq);
        let y = (r as f32) + (q as f32) * 0.5;
        let max_y = self.radius as f32;
        ((y + max_y) / (2.0 * max_y)).clamp(0.0, 1.0)
    }

    /// Cube distance between two hex squares.
    #[inline]
    pub fn distance(&self, a: u8, b: u8) -> u8 {
        let (q1, r1) = self.qr(a);
        let (q2, r2) = self.qr(b);
        let dq = (q1 - q2).abs();
        let dr = (r1 - r2).abs();
        let ds = ((-q1 - r1) - (-q2 - r2)).abs();
        dq.max(dr).max(ds) as u8
    }
}
