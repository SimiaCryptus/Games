use chromatic_core::{PieceKind, SplitMix64};

/// 32-gene bounded AI Personality Genome.
/// Controls material preferences, positional style, king aggression, trade bias, and psychology.
#[derive(Clone, Debug, PartialEq)]
pub struct PersonalityGenome {
    pub name: String,
    // Material multipliers (relative to base_value_cp; 1.0 = standard)
    pub w_pawn: f32,
    pub w_knight: f32,
    pub w_bishop: f32,
    pub w_rook: f32,
    pub w_queen: f32,
    pub w_exotic_compound: f32,
    pub w_exotic_special: f32,
    // Mobility & space (centipawns per unit)
    pub mobility_mg: f32,
    pub mobility_eg: f32,
    pub center_control: f32,
    pub flank_expansion: f32,
    pub piece_activity: f32,
    // King safety & aggression
    pub king_shelter: f32,
    pub king_open_file_pen: f32,
    pub king_attack_weight: f32,
    pub queen_tropism: f32,
    pub exotic_tropism: f32,
    pub check_bonus: f32,
    // Pawn structure
    pub passed_pawn_mg: f32,
    pub passed_pawn_eg: f32,
    pub doubled_pen: f32,
    pub isolated_pen: f32,
    pub pawn_storm_attack: f32,
    // Tactical & trade style
    pub trade_bias: f32,
    pub pair_bonus: f32,
    pub open_file_rider: f32,
    pub outpost_leaper: f32,
    pub pin_skewer_weight: f32,
    // Search & psychology
    pub contempt_cp: f32,
    pub aggression_asymmetry: f32,
    pub risk_tolerance: f32,
    pub tempo_bonus: f32,
}

pub const GENE_COUNT: usize = 32;

pub const GENE_BOUNDS: [(f32, f32); GENE_COUNT] = [
    (0.75, 1.35), // w_pawn
    (0.75, 1.40), // w_knight
    (0.75, 1.40), // w_bishop
    (0.80, 1.35), // w_rook
    (0.80, 1.30), // w_queen
    (0.75, 1.35), // w_exotic_compound
    (0.70, 1.45), // w_exotic_special
    (0.0, 14.0),  // mobility_mg
    (0.0, 14.0),  // mobility_eg
    (0.0, 40.0),  // center_control
    (-10.0, 25.0),// flank_expansion
    (0.0, 30.0),  // piece_activity
    (0.0, 45.0),  // king_shelter
    (0.0, 45.0),  // king_open_file_pen
    (0.0, 50.0),  // king_attack_weight
    (0.0, 25.0),  // queen_tropism
    (0.0, 25.0),  // exotic_tropism
    (0.0, 40.0),  // check_bonus
    (5.0, 60.0),  // passed_pawn_mg
    (15.0, 120.0),// passed_pawn_eg
    (0.0, 40.0),  // doubled_pen
    (0.0, 40.0),  // isolated_pen
    (0.0, 35.0),  // pawn_storm_attack
    (-35.0, 35.0),// trade_bias
    (0.0, 60.0),  // pair_bonus
    (0.0, 40.0),  // open_file_rider
    (0.0, 35.0),  // outpost_leaper
    (0.0, 35.0),  // pin_skewer_weight
    (-30.0, 60.0),// contempt_cp
    (0.70, 1.50), // aggression_asymmetry
    (0.0, 1.0),   // risk_tolerance
    (0.0, 30.0),  // tempo_bonus
];

impl Default for PersonalityGenome {
    fn default() -> Self {
        Self::grandmaster()
    }
}

impl PersonalityGenome {
    pub fn from_preset_name(name: &str) -> Self {
        match name.trim().to_ascii_lowercase().as_str() {
            "berserker" | "aggressive" | "gambit" => Self::berserker(),
            "fortress" | "iron-fortress" | "defensive" => Self::iron_fortress(),
            "sniper" | "chromatic-sniper" | "hypermodern" => Self::chromatic_sniper(),
            "trickster" | "chaos-trickster" | "chaos" => Self::chaos_trickster(),
            _ => Self::grandmaster(),
        }
    }

    pub fn grandmaster() -> Self {
        Self {
            name: "Grandmaster".into(),
            w_pawn: 1.0,
            w_knight: 1.0,
            w_bishop: 1.03,
            w_rook: 1.0,
            w_queen: 1.0,
            w_exotic_compound: 1.0,
            w_exotic_special: 1.0,
            mobility_mg: 4.5,
            mobility_eg: 5.5,
            center_control: 18.0,
            flank_expansion: 4.0,
            piece_activity: 14.0,
            king_shelter: 22.0,
            king_open_file_pen: 18.0,
            king_attack_weight: 16.0,
            queen_tropism: 8.0,
            exotic_tropism: 8.0,
            check_bonus: 12.0,
            passed_pawn_mg: 22.0,
            passed_pawn_eg: 62.0,
            doubled_pen: 14.0,
            isolated_pen: 16.0,
            pawn_storm_attack: 8.0,
            trade_bias: 2.0,
            pair_bonus: 32.0,
            open_file_rider: 18.0,
            outpost_leaper: 14.0,
            pin_skewer_weight: 12.0,
            contempt_cp: 8.0,
            aggression_asymmetry: 1.0,
            risk_tolerance: 0.35,
            tempo_bonus: 12.0,
        }
    }

    pub fn berserker() -> Self {
        Self {
            name: "Berserker".into(),
            w_pawn: 0.88,
            w_knight: 1.08,
            w_bishop: 1.05,
            w_rook: 1.05,
            w_queen: 1.12,
            w_exotic_compound: 1.14,
            w_exotic_special: 1.05,
            mobility_mg: 7.5,
            mobility_eg: 5.0,
            center_control: 22.0,
            flank_expansion: 10.0,
            piece_activity: 24.0,
            king_shelter: 10.0,
            king_open_file_pen: 8.0,
            king_attack_weight: 42.0,
            queen_tropism: 20.0,
            exotic_tropism: 20.0,
            check_bonus: 28.0,
            passed_pawn_mg: 16.0,
            passed_pawn_eg: 45.0,
            doubled_pen: 6.0,
            isolated_pen: 6.0,
            pawn_storm_attack: 28.0,
            trade_bias: -18.0,
            pair_bonus: 24.0,
            open_file_rider: 26.0,
            outpost_leaper: 20.0,
            pin_skewer_weight: 20.0,
            contempt_cp: 42.0,
            aggression_asymmetry: 1.38,
            risk_tolerance: 0.85,
            tempo_bonus: 22.0,
        }
    }

    pub fn iron_fortress() -> Self {
        Self {
            name: "Iron Fortress".into(),
            w_pawn: 1.14,
            w_knight: 1.02,
            w_bishop: 1.04,
            w_rook: 1.06,
            w_queen: 0.98,
            w_exotic_compound: 0.98,
            w_exotic_special: 0.96,
            mobility_mg: 3.5,
            mobility_eg: 6.0,
            center_control: 16.0,
            flank_expansion: 0.0,
            piece_activity: 10.0,
            king_shelter: 40.0,
            king_open_file_pen: 36.0,
            king_attack_weight: 10.0,
            queen_tropism: 4.0,
            exotic_tropism: 5.0,
            check_bonus: 6.0,
            passed_pawn_mg: 28.0,
            passed_pawn_eg: 85.0,
            doubled_pen: 28.0,
            isolated_pen: 30.0,
            pawn_storm_attack: 2.0,
            trade_bias: 22.0,
            pair_bonus: 35.0,
            open_file_rider: 16.0,
            outpost_leaper: 18.0,
            pin_skewer_weight: 10.0,
            contempt_cp: -10.0,
            aggression_asymmetry: 0.82,
            risk_tolerance: 0.12,
            tempo_bonus: 8.0,
        }
    }

    pub fn chromatic_sniper() -> Self {
        Self {
            name: "Chromatic Sniper".into(),
            w_pawn: 0.98,
            w_knight: 0.92,
            w_bishop: 1.22,
            w_rook: 1.10,
            w_queen: 1.05,
            w_exotic_compound: 1.12,
            w_exotic_special: 1.24,
            mobility_mg: 8.5,
            mobility_eg: 8.0,
            center_control: 14.0,
            flank_expansion: 18.0,
            piece_activity: 20.0,
            king_shelter: 22.0,
            king_open_file_pen: 20.0,
            king_attack_weight: 20.0,
            queen_tropism: 10.0,
            exotic_tropism: 16.0,
            check_bonus: 16.0,
            passed_pawn_mg: 24.0,
            passed_pawn_eg: 68.0,
            doubled_pen: 16.0,
            isolated_pen: 14.0,
            pawn_storm_attack: 10.0,
            trade_bias: 4.0,
            pair_bonus: 52.0,
            open_file_rider: 34.0,
            outpost_leaper: 10.0,
            pin_skewer_weight: 28.0,
            contempt_cp: 15.0,
            aggression_asymmetry: 1.08,
            risk_tolerance: 0.50,
            tempo_bonus: 14.0,
        }
    }

    pub fn chaos_trickster() -> Self {
        Self {
            name: "Chaos Trickster".into(),
            w_pawn: 0.92,
            w_knight: 1.24,
            w_bishop: 0.96,
            w_rook: 0.96,
            w_queen: 1.0,
            w_exotic_compound: 1.15,
            w_exotic_special: 1.32,
            mobility_mg: 6.5,
            mobility_eg: 6.5,
            center_control: 26.0,
            flank_expansion: 12.0,
            piece_activity: 22.0,
            king_shelter: 14.0,
            king_open_file_pen: 12.0,
            king_attack_weight: 26.0,
            queen_tropism: 12.0,
            exotic_tropism: 22.0,
            check_bonus: 22.0,
            passed_pawn_mg: 18.0,
            passed_pawn_eg: 50.0,
            doubled_pen: 8.0,
            isolated_pen: 8.0,
            pawn_storm_attack: 18.0,
            trade_bias: -28.0,
            pair_bonus: 18.0,
            open_file_rider: 14.0,
            outpost_leaper: 32.0,
            pin_skewer_weight: 22.0,
            contempt_cp: 32.0,
            aggression_asymmetry: 1.22,
            risk_tolerance: 0.78,
            tempo_bonus: 18.0,
        }
    }

    #[inline]
    pub fn piece_value(&self, kind: PieceKind) -> i32 {
        let base = kind.base_value_cp() as f32;
        let mult = match kind {
            PieceKind::Pawn => self.w_pawn,
            PieceKind::Knight => self.w_knight,
            PieceKind::Bishop => self.w_bishop,
            PieceKind::Rook => self.w_rook,
            PieceKind::Queen => self.w_queen,
            PieceKind::King => 1.0,
            PieceKind::Amazon
            | PieceKind::Chancellor
            | PieceKind::Archbishop
            | PieceKind::Marshal => self.w_exotic_compound,
            PieceKind::Archer | PieceKind::Empress | PieceKind::Jester => self.w_exotic_special,
        };
        (base * mult) as i32
    }

    pub fn to_vec(&self) -> [f32; GENE_COUNT] {
        [
            self.w_pawn,
            self.w_knight,
            self.w_bishop,
            self.w_rook,
            self.w_queen,
            self.w_exotic_compound,
            self.w_exotic_special,
            self.mobility_mg,
            self.mobility_eg,
            self.center_control,
            self.flank_expansion,
            self.piece_activity,
            self.king_shelter,
            self.king_open_file_pen,
            self.king_attack_weight,
            self.queen_tropism,
            self.exotic_tropism,
            self.check_bonus,
            self.passed_pawn_mg,
            self.passed_pawn_eg,
            self.doubled_pen,
            self.isolated_pen,
            self.pawn_storm_attack,
            self.trade_bias,
            self.pair_bonus,
            self.open_file_rider,
            self.outpost_leaper,
            self.pin_skewer_weight,
            self.contempt_cp,
            self.aggression_asymmetry,
            self.risk_tolerance,
            self.tempo_bonus,
        ]
    }

    pub fn from_vec(name: String, v: [f32; GENE_COUNT]) -> Self {
        let mut c = v;
        for i in 0..GENE_COUNT {
            c[i] = c[i].clamp(GENE_BOUNDS[i].0, GENE_BOUNDS[i].1);
        }
        Self {
            name,
            w_pawn: c[0],
            w_knight: c[1],
            w_bishop: c[2],
            w_rook: c[3],
            w_queen: c[4],
            w_exotic_compound: c[5],
            w_exotic_special: c[6],
            mobility_mg: c[7],
            mobility_eg: c[8],
            center_control: c[9],
            flank_expansion: c[10],
            piece_activity: c[11],
            king_shelter: c[12],
            king_open_file_pen: c[13],
            king_attack_weight: c[14],
            queen_tropism: c[15],
            exotic_tropism: c[16],
            check_bonus: c[17],
            passed_pawn_mg: c[18],
            passed_pawn_eg: c[19],
            doubled_pen: c[20],
            isolated_pen: c[21],
            pawn_storm_attack: c[22],
            trade_bias: c[23],
            pair_bonus: c[24],
            open_file_rider: c[25],
            outpost_leaper: c[26],
            pin_skewer_weight: c[27],
            contempt_cp: c[28],
            aggression_asymmetry: c[29],
            risk_tolerance: c[30],
            tempo_bonus: c[31],
        }
    }

    /// BLX-alpha blend crossover + bounded mutation.
    pub fn crossover_and_mutate(
        a: &Self,
        b: &Self,
        alpha: f32,
        mutation_rate: f32,
        mutation_scale: f32,
        rng: &mut SplitMix64,
        child_name: String,
    ) -> Self {
        let va = a.to_vec();
        let vb = b.to_vec();
        let mut out = [0.0f32; GENE_COUNT];
        for i in 0..GENE_COUNT {
            let lo = va[i].min(vb[i]);
            let hi = va[i].max(vb[i]);
            let span = hi - lo;
            let ext_lo = lo - alpha * span;
            let ext_hi = hi + alpha * span;
            let mut val = ext_lo + (rng.next_f64() as f32) * (ext_hi - ext_lo);
            if (rng.next_f64() as f32) < mutation_rate {
                // Approximate normal via sum of 3 uniforms in [-1, 1]
                let n = ((rng.next_f64() + rng.next_f64() + rng.next_f64()) as f32 - 1.5) * 0.8;
                let range = GENE_BOUNDS[i].1 - GENE_BOUNDS[i].0;
                val += n * range * mutation_scale;
            }
            out[i] = val.clamp(GENE_BOUNDS[i].0, GENE_BOUNDS[i].1);
        }
        Self::from_vec(child_name, out)
    }

    /// Zero-dependency compact JSON serialization.
    pub fn to_json(&self) -> String {
        let v = self.to_vec();
        let keys = [
            "w_pawn", "w_knight", "w_bishop", "w_rook", "w_queen", "w_exotic_compound",
            "w_exotic_special", "mobility_mg", "mobility_eg", "center_control", "flank_expansion",
            "piece_activity", "king_shelter", "king_open_file_pen", "king_attack_weight",
            "queen_tropism", "exotic_tropism", "check_bonus", "passed_pawn_mg", "passed_pawn_eg",
            "doubled_pen", "isolated_pen", "pawn_storm_attack", "trade_bias", "pair_bonus",
            "open_file_rider", "outpost_leaper", "pin_skewer_weight", "contempt_cp",
            "aggression_asymmetry", "risk_tolerance", "tempo_bonus",
        ];
        let mut s = format!("{{\"name\":\"{}\"", self.name.replace('"', "\\\""));
        for (k, val) in keys.iter().zip(v.iter()) {
            s.push_str(&format!(",\"{}\":{:.3}", k, val));
        }
        s.push('}');
        s
    }

    /// Zero-dependency JSON parser for PersonalityGenome (accepts partial overrides over Grandmaster).
    pub fn from_json(json: &str) -> Self {
        let mut base = Self::grandmaster();
        let keys = [
            "w_pawn", "w_knight", "w_bishop", "w_rook", "w_queen", "w_exotic_compound",
            "w_exotic_special", "mobility_mg", "mobility_eg", "center_control", "flank_expansion",
            "piece_activity", "king_shelter", "king_open_file_pen", "king_attack_weight",
            "queen_tropism", "exotic_tropism", "check_bonus", "passed_pawn_mg", "passed_pawn_eg",
            "doubled_pen", "isolated_pen", "pawn_storm_attack", "trade_bias", "pair_bonus",
            "open_file_rider", "outpost_leaper", "pin_skewer_weight", "contempt_cp",
            "aggression_asymmetry", "risk_tolerance", "tempo_bonus",
        ];
        if let Some(pos) = json.find("\"name\"") {
            if let Some(colon) = json[pos..].find(':') {
                let rest = json[pos + colon + 1..].trim_start();
                if let Some(stripped) = rest.strip_prefix('"') {
                    if let Some(end) = stripped.find('"') {
                        base.name = stripped[..end].to_string();
                    }
                }
            }
        }
        let mut vec = base.to_vec();
        for (i, key) in keys.iter().enumerate() {
            let pat = format!("\"{}\"", key);
            if let Some(pos) = json.find(&pat) {
                if let Some(colon) = json[pos + pat.len()..].find(':') {
                    let rest = json[pos + pat.len() + colon + 1..].trim_start();
                    let num_str: String = rest
                        .chars()
                        .take_while(|c| c.is_ascii_digit() || *c == '.' || *c == '-' || *c == '+')
                        .collect();
                    if let Ok(val) = num_str.parse::<f32>() {
                        vec[i] = val;
                    }
                }
            }
        }
        Self::from_vec(base.name, vec)
    }
}
