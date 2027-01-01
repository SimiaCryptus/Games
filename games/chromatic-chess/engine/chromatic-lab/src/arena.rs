use chromatic_ai::{PersonalityGenome, SearchLimits, Searcher};
use chromatic_core::{Board, Color, GameStatus, SplitMix64, VariantConfig, NUM_PIECE_KINDS};

#[derive(Clone, Debug)]
pub struct GameOutcome {
    pub winner: Option<Color>, // None = Draw
    pub plies: u16,
    pub mean_branching: f64,
    pub drama_swings: u32,
    pub piece_captures: [u32; NUM_PIECE_KINDS],
    pub checks_given: u32,
}

#[inline]
fn cp_to_win_prob(cp: i32) -> f64 {
    1.0 / (1.0 + (-((cp as f64) / 280.0)).exp())
}

/// Plays a single self-play or AI-vs-AI match and collects balance/drama telemetry.
pub fn play_game(
    config: &VariantConfig,
    white_genome: &PersonalityGenome,
    black_genome: &PersonalityGenome,
    white_limits: &SearchLimits,
    black_limits: &SearchLimits,
    max_plies: u16,
    opening_random_plies: u8,
    seed: u64,
) -> GameOutcome {
    let mut board = Board::from_config(config.clone());
    let mut white_searcher = Searcher::new(2);
    let mut black_searcher = Searcher::new(2);
    let mut rng = SplitMix64::new(seed);

    let mut total_legal = 0u64;
    let mut eval_probs: Vec<f64> = Vec::with_capacity(max_plies as usize);
    let mut piece_captures = [0u32; NUM_PIECE_KINDS];
    let mut checks_given = 0u32;
    let mut plies = 0u16;

    while plies < max_plies {
        let legal = board.generate_legal_moves();
        if legal.is_empty() {
            let winner = if board.in_check(board.side_to_move) {
                Some(board.side_to_move.opposite())
            } else {
                None
            };
            return finish_outcome(winner, plies, total_legal, &eval_probs, piece_captures, checks_given);
        }
        if board.halfmove_clock >= 100
            || board.is_threefold_repetition()
            || board.is_insufficient_material()
        {
            return finish_outcome(None, plies, total_legal, &eval_probs, piece_captures, checks_given);
        }

        total_legal += legal.len() as u64;

        let chosen = if (plies as u8) < opening_random_plies {
            legal[(rng.next_u64() as usize) % legal.len()]
        } else {
            let is_white = board.side_to_move == Color::White;
            let res = if is_white {
                let mut lim = white_limits.clone();
                lim.seed = seed.wrapping_add(plies as u64 * 17);
                white_searcher.search(&mut board, white_genome, &lim)
            } else {
                let mut lim = black_limits.clone();
                lim.seed = seed.wrapping_add(plies as u64 * 31);
                black_searcher.search(&mut board, black_genome, &lim)
            };
            let white_cp = if is_white { res.score_cp } else { -res.score_cp };
            eval_probs.push(cp_to_win_prob(white_cp));
            match res.best_move {
                Some(m) => m,
                None => break,
            }
        };

        if let Some(mover) = board.mailbox[chosen.from as usize] {
            if board.mailbox[chosen.to as usize].is_some()
                || chosen.flags == chromatic_core::FLAG_EN_PASSANT
                || chosen.flags == chromatic_core::FLAG_RIFLE
            {
                piece_captures[mover.kind.idx()] += 1;
            }
        }

        board.make_move(chosen);
        if board.in_check(board.side_to_move) {
            checks_given += 1;
        }
        plies += 1;
    }

    let winner = match board.status() {
        GameStatus::Checkmate(w) => Some(w),
        _ => None,
    };
    finish_outcome(winner, plies, total_legal, &eval_probs, piece_captures, checks_given)
}

fn finish_outcome(
    winner: Option<Color>,
    plies: u16,
    total_legal: u64,
    eval_probs: &[f64],
    piece_captures: [u32; NUM_PIECE_KINDS],
    checks_given: u32,
) -> GameOutcome {
    // Count dramatic win-probability swings (> 0.15 shift) during middlegame
    let mut drama_swings = 0u32;
    let start = eval_probs.len().min(6);
    for pair in eval_probs[start..].windows(2) {
        if (pair[1] - pair[0]).abs() >= 0.15 {
            drama_swings += 1;
        }
    }
    let mean_branching = if plies > 0 {
        total_legal as f64 / plies as f64
    } else {
        0.0
    };
    GameOutcome {
        winner,
        plies,
        mean_branching,
        drama_swings,
        piece_captures,
        checks_given,
    }
}

#[derive(Clone, Debug)]
pub struct VariantMetricsReport {
    pub variant_id: String,
    pub width: u8,
    pub height: u8,
    pub games_played: usize,
    pub white_wins: usize,
    pub black_wins: usize,
    pub draws: usize,
    pub first_mover_balance: f64,
    pub decisiveness: f64,
    pub drama_index: f64,
    pub skill_gradient: f64,
    pub median_plies: u16,
    pub mean_branching: f64,
    pub piece_dominance_entropy: f64,
    pub playability_score: f64,
}

impl VariantMetricsReport {
    pub fn to_json(&self) -> String {
        format!(
            "{{\"variant_id\":\"{}\",\"width\":{},\"height\":{},\"games\":{},\"white_wins\":{},\"black_wins\":{},\"draws\":{},\"first_mover_balance\":{:.4},\"decisiveness\":{:.4},\"drama_index\":{:.4},\"skill_gradient\":{:.4},\"median_plies\":{},\"mean_branching\":{:.2},\"piece_dominance_entropy\":{:.4},\"playability_score\":{:.2}}}",
            self.variant_id,
            self.width,
            self.height,
            self.games_played,
            self.white_wins,
            self.black_wins,
            self.draws,
            self.first_mover_balance,
            self.decisiveness,
            self.drama_index,
            self.skill_gradient,
            self.median_plies,
            self.mean_branching,
            self.piece_dominance_entropy,
            self.playability_score
        )
    }
}

/// Multi-threaded variant balance & playability analyzer (Cameron Browne–inspired metrics).
pub fn analyze_variant(
    config: &VariantConfig,
    games: usize,
    nodes_per_move: u64,
    threads: usize,
) -> VariantMetricsReport {
    let games = games.max(2);
    let threads = threads.max(1).min(games);
    let base_genome = PersonalityGenome::grandmaster();

    let equal_limits = SearchLimits {
        max_depth: 5,
        max_nodes: nodes_per_move.max(1_000),
        jitter_cp: 8,
        blunder_chance: 0.0,
        seed: 101,
    };

    // 1. Run equal-strength self-play in parallel
    let outcomes: Vec<GameOutcome> = std::thread::scope(|s| {
        let mut handles = Vec::new();
        let chunk = (games + threads - 1) / threads;
        for t in 0..threads {
            let start_idx = t * chunk;
            let end_idx = (start_idx + chunk).min(games);
            if start_idx >= end_idx {
                continue;
            }
            let cfg = config.clone();
            let g = base_genome.clone();
            let lim = equal_limits.clone();
            handles.push(s.spawn(move || {
                let mut local = Vec::with_capacity(end_idx - start_idx);
                for idx in start_idx..end_idx {
                    local.push(play_game(&cfg, &g, &g, &lim, &lim, 160, 2, 10_000 + idx as u64));
                }
                local
            }));
        }
        let mut all = Vec::with_capacity(games);
        for h in handles {
            all.extend(h.join().unwrap());
        }
        all
    });

    // 2. Run compact skill-gradient probe (strong vs weak, color-swapped)
    let probe_games = (games / 3).clamp(2, 12);
    let strong_lim = SearchLimits {
        max_depth: 5,
        max_nodes: (nodes_per_move * 2).max(4_000),
        jitter_cp: 0,
        blunder_chance: 0.0,
        seed: 707,
    };
    let weak_lim = SearchLimits {
        max_depth: 2,
        max_nodes: (nodes_per_move / 5).max(500),
        jitter_cp: 35,
        blunder_chance: 0.05,
        seed: 909,
    };
    let mut strong_pts = 0.0f64;
    for i in 0..probe_games {
        let strong_is_white = i % 2 == 0;
        let out = if strong_is_white {
            play_game(config, &base_genome, &base_genome, &strong_lim, &weak_lim, 140, 2, 50_000 + i as u64)
        } else {
            play_game(config, &base_genome, &base_genome, &weak_lim, &strong_lim, 140, 2, 50_000 + i as u64)
        };
        strong_pts += match out.winner {
            Some(Color::White) if strong_is_white => 1.0,
            Some(Color::Black) if !strong_is_white => 1.0,
            None => 0.5,
            _ => 0.0,
        };
    }
    let skill_gradient = strong_pts / probe_games as f64;

    let mut white_wins = 0usize;
    let mut black_wins = 0usize;
    let mut draws = 0usize;
    let mut plies_list = Vec::with_capacity(outcomes.len());
    let mut branching_sum = 0.0;
    let mut drama_sum = 0.0;
    let mut cap_totals = [0u64; NUM_PIECE_KINDS];

    for o in &outcomes {
        match o.winner {
            Some(Color::White) => white_wins += 1,
            Some(Color::Black) => black_wins += 1,
            None => draws += 1,
        }
        plies_list.push(o.plies);
        branching_sum += o.mean_branching;
        drama_sum += o.drama_swings as f64;
        for (i, &c) in o.piece_captures.iter().enumerate() {
            cap_totals[i] += c as u64;
        }
    }

    plies_list.sort_unstable();
    let median_plies = plies_list[plies_list.len() / 2];
    let n = outcomes.len() as f64;
    let first_mover_balance = (white_wins as f64 + 0.5 * draws as f64) / n;
    let decisiveness = 1.0 - (draws as f64 / n);
    let drama_index = drama_sum / n;
    let mean_branching = branching_sum / n;

    // Shannon entropy of piece capture participation (normalized to [0, 1])
    let total_caps: u64 = cap_totals.iter().sum();
    let active_kinds = cap_totals.iter().filter(|&&c| c > 0).count().max(2) as f64;
    let mut entropy = 0.0f64;
    if total_caps > 0 {
        for &c in &cap_totals {
            if c > 0 {
                let p = c as f64 / total_caps as f64;
                entropy -= p * p.ln();
            }
        }
        entropy /= active_kinds.ln();
    }

    // Composite Playability Score (0..100)
    let bal_score = (1.0 - ((first_mover_balance - 0.52).abs() / 0.30)).clamp(0.0, 1.0);
    let dec_score = (decisiveness / 0.85).clamp(0.0, 1.0);
    let drama_score = (drama_index / 4.0).clamp(0.0, 1.0);
    let skill_score = ((skill_gradient - 0.50) / 0.40).clamp(0.0, 1.0);
    let pace_score = if (30..=120).contains(&median_plies) {
        1.0
    } else if median_plies < 30 {
        (median_plies as f64 / 30.0).clamp(0.0, 1.0)
    } else {
        (1.0 - ((median_plies - 120) as f64 / 100.0)).clamp(0.2, 1.0)
    };
    let playability_score = 100.0
        * (0.25 * bal_score
            + 0.20 * dec_score
            + 0.15 * drama_score
            + 0.20 * skill_score
            + 0.10 * pace_score
            + 0.10 * entropy.clamp(0.0, 1.0));

    VariantMetricsReport {
        variant_id: config.id.clone(),
        width: config.width,
        height: config.height,
        games_played: outcomes.len(),
        white_wins,
        black_wins,
        draws,
        first_mover_balance,
        decisiveness,
        drama_index,
        skill_gradient,
        median_plies,
        mean_branching,
        piece_dominance_entropy: entropy,
        playability_score,
    }
}
