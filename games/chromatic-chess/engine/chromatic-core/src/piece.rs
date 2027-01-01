/// Piece color (two-player v1; extensible to FactionId for future Federation Chess).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[repr(u8)]
pub enum Color {
    White = 0,
    Black = 1,
}

impl Color {
    #[inline]
    pub const fn opposite(self) -> Self {
        match self {
            Color::White => Color::Black,
            Color::Black => Color::White,
        }
    }

    #[inline]
    pub const fn idx(self) -> usize {
        self as usize
    }

    #[inline]
    pub const fn forward_dir(self) -> i16 {
        match self {
            Color::White => 1,
            Color::Black => -1,
        }
    }
}

pub const NUM_PIECE_KINDS: usize = 13;

/// Standard + Exotic piece kinds.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[repr(u8)]
pub enum PieceKind {
    Pawn = 0,
    Knight = 1,
    Bishop = 2,
    Rook = 3,
    Queen = 4,
    King = 5,
    Amazon = 6,     // Z: Q + N
    Chancellor = 7, // C: R + N
    Archbishop = 8, // A: B + N
    Archer = 9,     // H: Diagonal move + Diagonal ranged rifle shot (max 3)
    Empress = 10,   // E: R + B2 + Orthogonal Cannon hopper capture
    Marshal = 11,   // M: Q3 + N
    Jester = 12,    // J: Mimic any friendly piece into empty space + 1-step King capture
}

impl PieceKind {
    pub const ALL: [PieceKind; NUM_PIECE_KINDS] = [
        PieceKind::Pawn,
        PieceKind::Knight,
        PieceKind::Bishop,
        PieceKind::Rook,
        PieceKind::Queen,
        PieceKind::King,
        PieceKind::Amazon,
        PieceKind::Chancellor,
        PieceKind::Archbishop,
        PieceKind::Archer,
        PieceKind::Empress,
        PieceKind::Marshal,
        PieceKind::Jester,
    ];

    #[inline]
    pub const fn idx(self) -> usize {
        self as usize
    }

    pub const fn code(self) -> char {
        match self {
            PieceKind::Pawn => 'P',
            PieceKind::Knight => 'N',
            PieceKind::Bishop => 'B',
            PieceKind::Rook => 'R',
            PieceKind::Queen => 'Q',
            PieceKind::King => 'K',
            PieceKind::Amazon => 'Z',
            PieceKind::Chancellor => 'C',
            PieceKind::Archbishop => 'A',
            PieceKind::Archer => 'H',
            PieceKind::Empress => 'E',
            PieceKind::Marshal => 'M',
            PieceKind::Jester => 'J',
        }
    }

    pub fn from_code(c: char) -> Option<Self> {
        match c.to_ascii_uppercase() {
            'P' => Some(PieceKind::Pawn),
            'N' => Some(PieceKind::Knight),
            'B' => Some(PieceKind::Bishop),
            'R' => Some(PieceKind::Rook),
            'Q' => Some(PieceKind::Queen),
            'K' => Some(PieceKind::King),
            'Z' => Some(PieceKind::Amazon),
            'C' => Some(PieceKind::Chancellor),
            'A' => Some(PieceKind::Archbishop),
            'H' => Some(PieceKind::Archer),
            'E' => Some(PieceKind::Empress),
            'M' => Some(PieceKind::Marshal),
            'J' => Some(PieceKind::Jester),
            _ => None,
        }
    }

    pub const fn name(self) -> &'static str {
        match self {
            PieceKind::Pawn => "Pawn",
            PieceKind::Knight => "Knight",
            PieceKind::Bishop => "Bishop",
            PieceKind::Rook => "Rook",
            PieceKind::Queen => "Queen",
            PieceKind::King => "King",
            PieceKind::Amazon => "Amazon",
            PieceKind::Chancellor => "Chancellor",
            PieceKind::Archbishop => "Archbishop",
            PieceKind::Archer => "Archer",
            PieceKind::Empress => "Empress",
            PieceKind::Marshal => "Marshal",
            PieceKind::Jester => "Jester",
        }
    }

    pub const fn base_value_cp(self) -> i32 {
        match self {
            PieceKind::Pawn => 100,
            PieceKind::Knight => 320,
            PieceKind::Bishop => 330,
            PieceKind::Rook => 500,
            PieceKind::Queen => 900,
            PieceKind::King => 20000,
            PieceKind::Amazon => 1250,
            PieceKind::Chancellor => 880,
            PieceKind::Archbishop => 780,
            PieceKind::Archer => 650,
            PieceKind::Empress => 720,
            PieceKind::Marshal => 760,
            PieceKind::Jester => 540,
        }
    }

    pub const fn is_royal(self) -> bool {
        matches!(self, PieceKind::King)
    }

    pub const fn is_exotic(self) -> bool {
        (self as u8) >= 6
    }

    pub const fn is_compound_exotic(self) -> bool {
        matches!(
            self,
            PieceKind::Amazon | PieceKind::Chancellor | PieceKind::Archbishop | PieceKind::Marshal
        )
    }

    pub const fn unicode_glyph(self, color: Color) -> char {
        match (self, color) {
            (PieceKind::King, Color::White) => '♔',
            (PieceKind::Queen, Color::White) => '♕',
            (PieceKind::Rook, Color::White) => '♖',
            (PieceKind::Bishop, Color::White) => '♗',
            (PieceKind::Knight, Color::White) => '♘',
            (PieceKind::Pawn, Color::White) => '♙',
            (PieceKind::King, Color::Black) => '♚',
            (PieceKind::Queen, Color::Black) => '♛',
            (PieceKind::Rook, Color::Black) => '♜',
            (PieceKind::Bishop, Color::Black) => '♝',
            (PieceKind::Knight, Color::Black) => '♞',
            (PieceKind::Pawn, Color::Black) => '♟',
            (PieceKind::Amazon, Color::White) => '★',
            (PieceKind::Amazon, Color::Black) => '✪',
            (PieceKind::Chancellor, Color::White) => '⛨',
            (PieceKind::Chancellor, Color::Black) => '⛉',
            (PieceKind::Archbishop, Color::White) => '✦',
            (PieceKind::Archbishop, Color::Black) => '✧',
            (PieceKind::Archer, Color::White) => '➶',
            (PieceKind::Archer, Color::Black) => '➷',
            (PieceKind::Empress, Color::White) => '❖',
            (PieceKind::Empress, Color::Black) => '◈',
            (PieceKind::Marshal, Color::White) => '⚔',
            (PieceKind::Marshal, Color::Black) => '⚔',
            (PieceKind::Jester, Color::White) => '☻',
            (PieceKind::Jester, Color::Black) => '☺',
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Piece {
    pub color: Color,
    pub kind: PieceKind,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MoveMode {
    QuietAndCapture,
    QuietOnly,
    CaptureOnly,
}

/// Betza-inspired composable movement atoms.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MoveAtom {
    /// Symmetric leaper by (dx, dy) in all signed/swapped permutations.
    Leaper { dx: u8, dy: u8, mode: MoveMode },
    /// Sliding rider along direction vectors generated by (dx, dy) up to max_dist (0 = unlimited).
    Rider { dx: u8, dy: u8, max_dist: u8, mode: MoveMode },
    /// Cannon/Hopper: leaps over exactly 1 intervening piece to land/capture beyond it.
    Hopper { dx: u8, dy: u8, max_dist: u8, mode: MoveMode },
    /// Rifle capture: shoots an enemy piece along ray (dx, dy) up to max_dist without moving.
    Rifle { dx: u8, dy: u8, max_dist: u8 },
}

/// Returns the Betza movement atoms for each non-Pawn piece kind.
/// Pawn and Jester's MimicFriendlyEmpty are handled cleanly in movegen alongside these atoms.
pub fn piece_atoms(kind: PieceKind) -> &'static [MoveAtom] {
    use MoveAtom::*;
    use MoveMode::*;

    static KING_ATOMS: [MoveAtom; 2] = [
        Leaper { dx: 1, dy: 0, mode: QuietAndCapture },
        Leaper { dx: 1, dy: 1, mode: QuietAndCapture },
    ];
    static KNIGHT_ATOMS: [MoveAtom; 1] = [
        Leaper { dx: 1, dy: 2, mode: QuietAndCapture },
    ];
    static BISHOP_ATOMS: [MoveAtom; 1] = [
        Rider { dx: 1, dy: 1, max_dist: 0, mode: QuietAndCapture },
    ];
    static ROOK_ATOMS: [MoveAtom; 1] = [
        Rider { dx: 1, dy: 0, max_dist: 0, mode: QuietAndCapture },
    ];
    static QUEEN_ATOMS: [MoveAtom; 2] = [
        Rider { dx: 1, dy: 0, max_dist: 0, mode: QuietAndCapture },
        Rider { dx: 1, dy: 1, max_dist: 0, mode: QuietAndCapture },
    ];
    static AMAZON_ATOMS: [MoveAtom; 3] = [
        Rider { dx: 1, dy: 0, max_dist: 0, mode: QuietAndCapture },
        Rider { dx: 1, dy: 1, max_dist: 0, mode: QuietAndCapture },
        Leaper { dx: 1, dy: 2, mode: QuietAndCapture },
    ];
    static CHANCELLOR_ATOMS: [MoveAtom; 2] = [
        Rider { dx: 1, dy: 0, max_dist: 0, mode: QuietAndCapture },
        Leaper { dx: 1, dy: 2, mode: QuietAndCapture },
    ];
    static ARCHBISHOP_ATOMS: [MoveAtom; 2] = [
        Rider { dx: 1, dy: 1, max_dist: 0, mode: QuietAndCapture },
        Leaper { dx: 1, dy: 2, mode: QuietAndCapture },
    ];
    static ARCHER_ATOMS: [MoveAtom; 2] = [
        Rider { dx: 1, dy: 1, max_dist: 0, mode: QuietOnly },
        Rifle { dx: 1, dy: 1, max_dist: 3 },
    ];
    static EMPRESS_ATOMS: [MoveAtom; 3] = [
        Rider { dx: 1, dy: 0, max_dist: 0, mode: QuietAndCapture },
        Rider { dx: 1, dy: 1, max_dist: 2, mode: QuietAndCapture },
        Hopper { dx: 1, dy: 0, max_dist: 0, mode: CaptureOnly },
    ];
    static MARSHAL_ATOMS: [MoveAtom; 3] = [
        Rider { dx: 1, dy: 0, max_dist: 3, mode: QuietAndCapture },
        Rider { dx: 1, dy: 1, max_dist: 3, mode: QuietAndCapture },
        Leaper { dx: 1, dy: 2, mode: QuietAndCapture },
    ];
    static JESTER_CAPTURE_ATOMS: [MoveAtom; 2] = [
        Leaper { dx: 1, dy: 0, mode: CaptureOnly },
        Leaper { dx: 1, dy: 1, mode: CaptureOnly },
    ];
    static EMPTY_ATOMS: [MoveAtom; 0] = [];

    match kind {
        PieceKind::Pawn => &EMPTY_ATOMS,
        PieceKind::King => &KING_ATOMS,
        PieceKind::Knight => &KNIGHT_ATOMS,
        PieceKind::Bishop => &BISHOP_ATOMS,
        PieceKind::Rook => &ROOK_ATOMS,
        PieceKind::Queen => &QUEEN_ATOMS,
        PieceKind::Amazon => &AMAZON_ATOMS,
        PieceKind::Chancellor => &CHANCELLOR_ATOMS,
        PieceKind::Archbishop => &ARCHBISHOP_ATOMS,
        PieceKind::Archer => &ARCHER_ATOMS,
        PieceKind::Empress => &EMPRESS_ATOMS,
        PieceKind::Marshal => &MARSHAL_ATOMS,
        PieceKind::Jester => &JESTER_CAPTURE_ATOMS,
    }
}

/// Expand (dx, dy) into unique signed/swapped direction vectors.
pub fn expand_dirs(dx: u8, dy: u8) -> Vec<(i16, i16)> {
    let a = dx as i16;
    let b = dy as i16;
    let candidates = [
        (a, b), (a, -b), (-a, b), (-a, -b),
        (b, a), (b, -a), (-b, a), (-b, -a),
    ];
    let mut out = Vec::with_capacity(8);
    for d in candidates {
        if d != (0, 0) && !out.contains(&d) {
            out.push(d);
        }
    }
    out
}
