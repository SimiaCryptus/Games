use crate::piece::PieceKind;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum VariantPreset {
    Classic,
    MiniBlitz,
    Capablanca,
    GrandChromatic,
    ExoticCitadel,
    AmazonDuel,
    Chess960,
    ChromaticRandom,
    HexGlinski,
    HexChromatic,
}

impl VariantPreset {
    pub fn from_str_id(s: &str) -> Option<Self> {
        match s.trim().to_ascii_lowercase().as_str() {
            "classic" | "standard" => Some(Self::Classic),
            "mini-blitz" | "mini" | "6x6" => Some(Self::MiniBlitz),
            "capablanca" | "10x8" => Some(Self::Capablanca),
            "grand-chromatic" | "grand" | "10x10" => Some(Self::GrandChromatic),
            "exotic-citadel" | "citadel" | "12x10" => Some(Self::ExoticCitadel),
            "amazon-duel" | "amazon" => Some(Self::AmazonDuel),
            "chess960" | "frc" => Some(Self::Chess960),
            "chromatic-random" | "random" => Some(Self::ChromaticRandom),
            "hex-glinski" | "hex" | "glinski" | "hexagonal" => Some(Self::HexGlinski),
            "hex-chromatic" | "hex-exotic" => Some(Self::HexChromatic),
            _ => None,
        }
    }

    pub const fn id(self) -> &'static str {
        match self {
            Self::Classic => "classic",
            Self::MiniBlitz => "mini-blitz",
            Self::Capablanca => "capablanca",
            Self::GrandChromatic => "grand-chromatic",
            Self::ExoticCitadel => "exotic-citadel",
            Self::AmazonDuel => "amazon-duel",
            Self::Chess960 => "chess960",
            Self::ChromaticRandom => "chromatic-random",
            Self::HexGlinski => "hex-glinski",
            Self::HexChromatic => "hex-chromatic",
        }
    }

    pub const fn label(self) -> &'static str {
        match self {
            Self::Classic => "Classic (8×8)",
            Self::MiniBlitz => "Mini Blitz (6×6)",
            Self::Capablanca => "Capablanca (10×8)",
            Self::GrandChromatic => "Grand Chromatic (10×10)",
            Self::ExoticCitadel => "Exotic Citadel (12×10)",
            Self::AmazonDuel => "Amazon Duel (8×8)",
            Self::Chess960 => "Chess960 (8×8)",
            Self::ChromaticRandom => "Chromatic Random",
            Self::HexGlinski => "Hexagonal · Gliński (91)",
            Self::HexChromatic => "Hex Chromatic Exotic (91)",
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct VariantConfig {
    pub id: String,
    pub is_hex: bool,
    pub hex_radius: u8,
    pub width: u8,
    pub height: u8,
    pub back_rank: Vec<PieceKind>,
    pub pawn_init_step: u8,
    pub enable_castling: bool,
    pub promotion_pool: Vec<PieceKind>,
    pub seed: u64,
}

impl VariantConfig {
    pub fn from_preset(preset: VariantPreset, seed: u64) -> Self {
        use PieceKind::*;
        match preset {
            VariantPreset::Classic => Self::new(
                "classic",
                8,
                8,
                vec![Rook, Knight, Bishop, Queen, King, Bishop, Knight, Rook],
                2,
                true,
                vec![Queen, Rook, Bishop, Knight],
                seed,
            ),
            VariantPreset::MiniBlitz => Self::new(
                "mini-blitz",
                6,
                6,
                vec![Rook, Knight, Queen, King, Knight, Rook],
                1,
                false,
                vec![Queen, Rook, Knight],
                seed,
            ),
            VariantPreset::Capablanca => Self::new(
                "capablanca",
                10,
                8,
                vec![Rook, Knight, Archbishop, Bishop, Queen, King, Bishop, Chancellor, Knight, Rook],
                2,
                true,
                vec![Queen, Chancellor, Archbishop, Rook, Bishop, Knight],
                seed,
            ),
            VariantPreset::GrandChromatic => Self::new(
                "grand-chromatic",
                10,
                10,
                vec![Rook, Knight, Archbishop, Bishop, Queen, King, Bishop, Chancellor, Knight, Rook],
                3,
                true,
                vec![Queen, Chancellor, Archbishop, Rook, Bishop, Knight],
                seed,
            ),
            VariantPreset::ExoticCitadel => Self::new(
                "exotic-citadel",
                12,
                10,
                vec![
                    Rook, Knight, Marshal, Bishop, Archer, Queen, King, Empress, Bishop, Jester,
                    Knight, Rook,
                ],
                3,
                true,
                vec![Amazon, Queen, Chancellor, Archbishop, Marshal, Empress, Archer, Jester, Rook],
                seed,
            ),
            VariantPreset::AmazonDuel => Self::new(
                "amazon-duel",
                8,
                8,
                vec![Rook, Knight, Bishop, Amazon, King, Bishop, Knight, Rook],
                2,
                true,
                vec![Amazon, Queen, Rook, Bishop, Knight],
                seed,
            ),
            VariantPreset::Chess960 => Self::chess960(seed),
            VariantPreset::ChromaticRandom => Self::chromatic_random(8, 8, seed),
            VariantPreset::HexGlinski => Self::hex_variant("hex-glinski", 5, false, seed),
            VariantPreset::HexChromatic => Self::hex_variant("hex-chromatic", 5, true, seed),
        }
    }

    pub fn hex_variant(id: &str, radius: u8, exotic: bool, seed: u64) -> Self {
        use PieceKind::*;
        let r = radius.clamp(4, 5);
        let promo = if exotic {
            vec![Amazon, Queen, Chancellor, Archbishop, Marshal, Empress, Archer, Jester, Rook]
        } else {
            vec![Queen, Rook, Bishop, Knight]
        };
        Self {
            id: id.to_string(),
            is_hex: true,
            hex_radius: r,
            width: r * 2 + 1,
            height: r * 2 + 1,
            back_rank: vec![],
            pawn_init_step: 2,
            enable_castling: false,
            promotion_pool: promo,
            seed,
        }
    }

    #[allow(clippy::too_many_arguments)]
    pub fn new(
        id: &str,
        width: u8,
        height: u8,
        back_rank: Vec<PieceKind>,
        pawn_init_step: u8,
        enable_castling: bool,
        promotion_pool: Vec<PieceKind>,
        seed: u64,
    ) -> Self {
        let w = width.clamp(5, 16);
        let h = height.clamp(5, 16);
        let mut br = back_rank;
        if br.len() != w as usize {
            br = build_symmetric_rank(w, &br);
        }
        Self {
            id: id.to_string(),
            is_hex: false,
            hex_radius: 0,
            width: w,
            height: h,
            back_rank: br,
            pawn_init_step: pawn_init_step.clamp(1, (h.saturating_sub(3)).max(1)),
            enable_castling: enable_castling && w >= 6,
            promotion_pool: if promotion_pool.is_empty() {
                vec![PieceKind::Queen, PieceKind::Rook, PieceKind::Bishop, PieceKind::Knight]
            } else {
                promotion_pool
            },
            seed,
        }
    }

    /// Standard Fischer Random (Chess960) generator from seed (0..959).
    pub fn chess960(seed: u64) -> Self {
        use PieceKind::*;
        let n = (seed % 960) as usize;
        let mut rank = [None; 8];
        let b1 = (n % 4) * 2 + 1; // light square (1,3,5,7)
        let n2 = n / 4;
        let b2 = (n2 % 4) * 2; // dark square (0,2,4,6)
        let n3 = n2 / 4;
        let q_idx = n3 % 6;
        let n4 = n3 / 6;

        rank[b1] = Some(Bishop);
        rank[b2] = Some(Bishop);

        let mut empty_slots: Vec<usize> = (0..8).filter(|&i| rank[i].is_none()).collect();
        let q_sq = empty_slots.remove(q_idx);
        rank[q_sq] = Some(Queen);

        // 10 pairs of knight placements among 5 remaining squares
        const KNIGHT_TABLE: [(usize, usize); 10] = [
            (0, 1), (0, 2), (0, 3), (0, 4),
            (1, 2), (1, 3), (1, 4),
            (2, 3), (2, 4),
            (3, 4),
        ];
        let (k1, k2) = KNIGHT_TABLE[n4 % 10];
        let nsq1 = empty_slots[k1];
        let nsq2 = empty_slots[k2];
        rank[nsq1] = Some(Knight);
        rank[nsq2] = Some(Knight);

        let rem: Vec<usize> = (0..8).filter(|&i| rank[i].is_none()).collect();
        rank[rem[0]] = Some(Rook);
        rank[rem[1]] = Some(King);
        rank[rem[2]] = Some(Rook);

        let back_rank: Vec<PieceKind> = rank.into_iter().map(|p| p.unwrap()).collect();
        Self::new(
            "chess960",
            8,
            8,
            back_rank,
            2,
            true,
            vec![Queen, Rook, Bishop, Knight],
            seed,
        )
    }

    /// Seeded symmetric random variant generator for any W x H board.
    pub fn chromatic_random(width: u8, height: u8, seed: u64) -> Self {
        use PieceKind::*;
        let w = width.clamp(5, 16);
        let h = height.clamp(5, 16);
        let mut rng = SplitMix64::new(seed ^ ((w as u64) << 16) ^ ((h as u64) << 24) ^ 0x9E37_79B9);

        let wing_pool = [
            Rook, Knight, Bishop, Chancellor, Archbishop, Archer, Empress, Marshal, Jester,
        ];
        let royal_partner_pool = [Queen, Chancellor, Archbishop, Empress, Marshal, Amazon];

        let mut back = vec![Pawn; w as usize];
        let half = (w as usize) / 2;

        if w % 2 == 0 {
            let queen_like = royal_partner_pool[(rng.next_u64() as usize) % royal_partner_pool.len()];
            back[half - 1] = queen_like;
            back[half] = King;
            for i in 0..(half - 1) {
                let p = if i == 0 && w >= 6 {
                    // Anchor corners with a rook-like piece for clean castling
                    if rng.next_u64() % 3 == 0 { Empress } else { Rook }
                } else {
                    wing_pool[(rng.next_u64() as usize) % wing_pool.len()]
                };
                back[i] = p;
                back[w as usize - 1 - i] = p;
            }
        } else {
            back[half] = King;
            for i in 0..half {
                let p = if i == 0 && w >= 6 {
                    Rook
                } else {
                    wing_pool[(rng.next_u64() as usize) % wing_pool.len()]
                };
                back[i] = p;
                back[w as usize - 1 - i] = p;
            }
        }

        let mut promo: Vec<PieceKind> = back
            .iter()
            .copied()
            .filter(|p| !p.is_royal() && *p != Pawn)
            .collect();
        promo.push(Queen);
        promo.sort_by_key(|p| std::cmp::Reverse(p.base_value_cp()));
        promo.dedup();

        let pawn_step = if h >= 10 { 3 } else if h >= 7 { 2 } else { 1 };
        Self::new(
            "chromatic-random",
            w,
            h,
            back,
            pawn_step,
            w >= 6,
            promo,
            seed,
        )
    }

    /// Build a custom symmetric layout from a string of piece codes (either full width or wing half).
    pub fn from_custom_layout(width: u8, height: u8, layout_str: &str) -> Self {
        let w = width.clamp(5, 16);
        let h = height.clamp(5, 16);
        let parsed: Vec<PieceKind> = layout_str
            .chars()
            .filter_map(PieceKind::from_code)
            .collect();
        let back = build_symmetric_rank(w, &parsed);
        let mut promo: Vec<PieceKind> = back
            .iter()
            .copied()
            .filter(|p| !p.is_royal() && *p != PieceKind::Pawn)
            .collect();
        if !promo.contains(&PieceKind::Queen) {
            promo.push(PieceKind::Queen);
        }
        promo.sort_by_key(|p| std::cmp::Reverse(p.base_value_cp()));
        promo.dedup();
        let pawn_step = if h >= 10 { 3 } else if h >= 7 { 2 } else { 1 };
        Self::new("custom", w, h, back, pawn_step, w >= 6, promo, 0)
    }
}

/// Ensures a valid back rank of exact length `width` containing exactly one King.
pub fn build_symmetric_rank(width: u8, input: &[PieceKind]) -> Vec<PieceKind> {
    use PieceKind::*;
    let w = width as usize;
    if input.len() == w && input.iter().filter(|&&p| p == King).count() == 1 {
        return input.to_vec();
    }
    let default_wing = [Rook, Knight, Bishop, Chancellor, Archbishop, Marshal, Archer, Empress];
    let wing: Vec<PieceKind> = input
        .iter()
        .copied()
        .filter(|&p| p != King && p != Pawn)
        .collect();
    let mut out = vec![Rook; w];
    let half = w / 2;
    if w % 2 == 0 {
        out[half - 1] = Queen;
        out[half] = King;
        for i in 0..(half - 1) {
            let p = wing
                .get(i)
                .copied()
                .unwrap_or(default_wing[i % default_wing.len()]);
            out[i] = p;
            out[w - 1 - i] = p;
        }
    } else {
        out[half] = King;
        for i in 0..half {
            let p = wing
                .get(i)
                .copied()
                .unwrap_or(default_wing[i % default_wing.len()]);
            out[i] = p;
            out[w - 1 - i] = p;
        }
    }
    out
}

/// Fast deterministic SplitMix64 PRNG (zero external dependencies).
#[derive(Clone, Copy, Debug)]
pub struct SplitMix64 {
    state: u64,
}

impl SplitMix64 {
    pub const fn new(seed: u64) -> Self {
        Self { state: seed.wrapping_add(0x9E37_79B9_7F4A_7C15) }
    }

    #[inline]
    pub fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    #[inline]
    pub fn next_f64(&mut self) -> f64 {
        ((self.next_u64() >> 11) as f64) * (1.0 / ((1u64 << 53) as f64))
    }
}
