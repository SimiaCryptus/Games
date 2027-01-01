use crate::genome::PersonalityGenome;
use chromatic_core::{Board, Color, PieceKind, Topology};

/// Tapered, board-size-agnostic evaluation parameterized by `PersonalityGenome`.
/// Returns score in centipawns from the perspective of `board.side_to_move`.
pub fn evaluate(board: &Board, genome: &PersonalityGenome) -> i32 {
    let w = board.grid.width as f32;
    let h = board.grid.height as f32;
    let center_f = (w - 1.0) * 0.5;
    let center_r = (h - 1.0) * 0.5;
    let max_dist = (center_f + center_r).max(1.0);

    let mut mg = [0.0f32; 2];
    let mut eg = [0.0f32; 2];
    let mut phase = 0i32;
    let mut pawn_files = [[0u8; 16]; 2];
    let mut total_non_pawn_material = 0i32;

    let king_coords = [
        board.grid.coords(board.king_sq[0]),
        board.grid.coords(board.king_sq[1]),
    ];

    for color in [Color::White, Color::Black] {
        let c = color.idx();
        let opp = color.opposite().idx();
        let (ekf, ekr) = king_coords[opp];

        for sq in board.occ[c].iter() {
            let piece = board.mailbox[sq as usize].unwrap();
            let (f, r) = if let Some(hg) = &board.hex {
                hg.file_rank(sq)
            } else {
                board.grid.coords(sq)
            };
            let val = genome.piece_value(piece.kind) as f32;
            if piece.kind != PieceKind::King {
                mg[c] += val;
                eg[c] += val;
            }
            if piece.kind != PieceKind::King && piece.kind != PieceKind::Pawn {
                total_non_pawn_material += piece.kind.base_value_cp();
                phase += match piece.kind {
                    PieceKind::Knight | PieceKind::Bishop => 1,
                    PieceKind::Rook | PieceKind::Jester => 2,
                    PieceKind::Archer | PieceKind::Empress | PieceKind::Marshal => 3,
                    PieceKind::Queen | PieceKind::Chancellor | PieceKind::Archbishop => 4,
                    PieceKind::Amazon => 6,
                    _ => 0,
                };
            }

            // Normalized center proximity & advancement (works for both RectGrid and HexGrid!)
            let (centrality, adv, tropism) = if let Some(hg) = &board.hex {
                let (q, hr) = hg.qr(sq);
                let dist_origin = q.abs().max(hr.abs()).max((-q - hr).abs()) as f32;
                let cent = (1.0 - dist_origin / (hg.radius as f32).max(1.0)).clamp(0.0, 1.0);
                let ny = hg.norm_y(sq);
                let a = if color == Color::White { ny } else { 1.0 - ny };
                let kd = hg.distance(sq, board.king_sq[opp]) as f32;
                let trop = (1.0 - kd / (2.0 * hg.radius as f32).max(1.0)).clamp(0.0, 1.0);
                (cent, a, trop)
            } else {
                let dist_center = (f as f32 - center_f).abs() + (r as f32 - center_r).abs();
                let cent = (1.0 - dist_center / max_dist).clamp(0.0, 1.0);
                let a = if color == Color::White {
                    (r as f32) / (h - 1.0).max(1.0)
                } else {
                    ((board.grid.height - 1 - r) as f32) / (h - 1.0).max(1.0)
                };
                let king_dist = ((f as i16 - ekf as i16).abs() + (r as i16 - ekr as i16).abs()) as f32;
                let trop = (1.0 - king_dist / (w + h)).clamp(0.0, 1.0);
                (cent, a, trop)
            };

            match piece.kind {
                PieceKind::Pawn => {
                    pawn_files[c][f as usize] += 1;
                    // Advancement & center pawns
                    mg[c] += adv * genome.pawn_storm_attack + centrality * genome.center_control * 0.6;
                    eg[c] += adv * adv * genome.passed_pawn_eg * 0.6;
                }
                PieceKind::Knight => {
                    mg[c] += centrality * genome.center_control * 1.4 + adv * genome.outpost_leaper * 0.6;
                    eg[c] += centrality * genome.center_control * 0.9;
                    mg[c] += tropism * genome.king_attack_weight * 0.4;
                }
                PieceKind::Bishop => {
                    mg[c] += centrality * genome.center_control + genome.flank_expansion * 0.5;
                    eg[c] += centrality * genome.center_control * 0.8 + genome.mobility_eg * 1.5;
                    mg[c] += tropism * genome.king_attack_weight * 0.35;
                }
                PieceKind::Rook => {
                    mg[c] += adv * genome.piece_activity * 0.6 + tropism * genome.king_attack_weight * 0.45;
                    eg[c] += adv * genome.piece_activity * 0.8;
                }
                PieceKind::Queen => {
                    mg[c] += centrality * genome.center_control * 0.7 + tropism * genome.queen_tropism * 1.4;
                    eg[c] += centrality * genome.center_control * 1.1 + tropism * genome.queen_tropism;
                }
                PieceKind::King => {
                    // Middlegame: prefer corner/back-rank shelter; Endgame: centralize King!
                    let back_safety = 1.0 - adv;
                    let flank_safety = 1.0 - centrality;
                    mg[c] += (back_safety * 0.7 + flank_safety * 0.3) * genome.king_shelter * 1.6;
                    eg[c] += centrality * genome.center_control * 1.8;
                }
                k if k.is_exotic() => {
                    mg[c] += centrality * genome.center_control * 1.1
                        + tropism * (genome.exotic_tropism + genome.king_attack_weight * 0.5)
                        + adv * genome.piece_activity * 0.5;
                    eg[c] += centrality * genome.center_control * 1.0 + tropism * genome.exotic_tropism;
                }
                _ => {}
            }
        }

        // Bishop / exotic pair bonuses
        if board.piece_bb[c][PieceKind::Bishop.idx()].count_ones() >= 2 {
            mg[c] += genome.pair_bonus;
            eg[c] += genome.pair_bonus * 1.15;
        }
        let exotic_count = (6..13)
            .map(|k| board.piece_bb[c][k].count_ones())
            .sum::<u32>();
        if exotic_count >= 2 {
            mg[c] += genome.pair_bonus * 0.6;
            eg[c] += genome.pair_bonus * 0.6;
        }
    }

    // Pawn structure (doubled, isolated, open-file rooks/riders, king pawn shelter)
    for color in [Color::White, Color::Black] {
        let c = color.idx();
        let opp = color.opposite().idx();
        for f in 0..(board.grid.width as usize) {
            let cnt = pawn_files[c][f];
            if cnt > 1 {
                let pen = (cnt - 1) as f32 * genome.doubled_pen;
                mg[c] -= pen;
                eg[c] -= pen * 1.2;
            }
            if cnt > 0 {
                let left = f > 0 && pawn_files[c][f - 1] > 0;
                let right = f + 1 < (board.grid.width as usize) && pawn_files[c][f + 1] > 0;
                if !left && !right {
                    mg[c] -= genome.isolated_pen;
                    eg[c] -= genome.isolated_pen * 1.1;
                }
                // Semi-passed file heuristic (no opposing pawn on same or adjacent file)
                let opp_block = pawn_files[opp][f] > 0
                    || (f > 0 && pawn_files[opp][f - 1] > 0)
                    || (f + 1 < (board.grid.width as usize) && pawn_files[opp][f + 1] > 0);
                if !opp_block {
                    mg[c] += genome.passed_pawn_mg;
                    eg[c] += genome.passed_pawn_eg;
                }
            }
        }

        // Open file bonus for Rooks, Chancellors, Empresses, Queens, Amazons
        let riders = board.piece_bb[c][PieceKind::Rook.idx()]
            | board.piece_bb[c][PieceKind::Chancellor.idx()]
            | board.piece_bb[c][PieceKind::Empress.idx()]
            | board.piece_bb[c][PieceKind::Queen.idx()]
            | board.piece_bb[c][PieceKind::Amazon.idx()];
        for sq in riders.iter() {
            let (f, _) = board.grid.coords(sq);
            if pawn_files[c][f as usize] == 0 {
                let mult = if pawn_files[opp][f as usize] == 0 { 1.0 } else { 0.55 };
                mg[c] += genome.open_file_rider * mult;
                eg[c] += genome.open_file_rider * mult * 0.7;
            }
        }

        // King open-file penalty
        let (kf, _) = king_coords[c];
        if pawn_files[c][kf as usize] == 0 {
            mg[c] -= genome.king_open_file_pen;
        }
    }

    // Trade bias: positive trade_bias rewards lower remaining material when ahead,
    // negative trade_bias rewards keeping lots of pieces on the board for chaos/tactics.
    let mat_norm = (total_non_pawn_material as f32 / 6000.0).clamp(0.0, 2.0);
    let stm = board.side_to_move.idx();
    let opp = board.side_to_move.opposite().idx();

    let max_phase = 24.0f32.max((board.grid.width as f32) * 3.0);
    let mg_w = (phase as f32 / max_phase).clamp(0.0, 1.0);
    let eg_w = 1.0 - mg_w;

    let my_score = mg[stm] * mg_w + eg[stm] * eg_w;
    let opp_score = mg[opp] * mg_w + eg[opp] * eg_w;

    // Aggression asymmetry slightly amplifies our own positional activity relative to opponent
    let mut score = my_score * (0.5 + 0.5 * genome.aggression_asymmetry)
        - opp_score * (1.5 - 0.5 * genome.aggression_asymmetry)
        + genome.tempo_bonus;

    // Apply trade_bias gently (scaled by material on board)
    if genome.trade_bias.abs() > 0.1 {
        let sign = if score >= 0.0 { 1.0 } else { -1.0 };
        score -= sign * genome.trade_bias * mat_norm * 0.5;
    }

    score.round() as i32
}
