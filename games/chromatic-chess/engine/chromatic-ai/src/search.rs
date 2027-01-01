use crate::eval::evaluate;
use crate::genome::PersonalityGenome;
use crate::tt::{TTFlag, TranspositionTable};
use chromatic_core::{Board, Move, SplitMix64, FLAG_EN_PASSANT, FLAG_RIFLE};

pub const INF_SCORE: i32 = 30_000;
pub const MATE_SCORE: i32 = 29_000;

#[derive(Clone, Debug)]
pub struct SearchLimits {
    pub max_depth: u8,
    pub max_nodes: u64,
    pub jitter_cp: i32,
    pub blunder_chance: f32,
    pub seed: u64,
}

impl Default for SearchLimits {
    fn default() -> Self {
        Self {
            max_depth: 5,
            max_nodes: 30_000,
            jitter_cp: 0,
            blunder_chance: 0.0,
            seed: 42,
        }
    }
}

#[derive(Clone, Debug)]
pub struct SearchResult {
    pub best_move: Option<Move>,
    pub score_cp: i32,
    pub depth: u8,
    pub nodes: u64,
}

pub struct Searcher {
    pub tt: TranspositionTable,
    pub nodes: u64,
    pub max_nodes: u64,
    pub aborted: bool,
    killers: [[Option<Move>; 2]; 64],
    history: [[i32; 256]; 2],
}

impl Searcher {
    pub fn new(tt_mb: usize) -> Self {
        Self {
            tt: TranspositionTable::with_mb(tt_mb),
            nodes: 0,
            max_nodes: u64::MAX,
            aborted: false,
            killers: [[None; 2]; 64],
            history: [[0; 256]; 2],
        }
    }

    pub fn search(
        &mut self,
        board: &mut Board,
        genome: &PersonalityGenome,
        limits: &SearchLimits,
    ) -> SearchResult {
        self.nodes = 0;
        self.max_nodes = limits.max_nodes.max(64);
        self.aborted = false;
        self.killers = [[None; 2]; 64];
        for side in &mut self.history {
            for h in side.iter_mut() {
                *h >>= 2;
            }
        }

        let mut root_moves = board.generate_legal_moves();
        if root_moves.is_empty() {
            let score = if board.in_check(board.side_to_move) { -MATE_SCORE } else { 0 };
            return SearchResult { best_move: None, score_cp: score, depth: 0, nodes: 0 };
        }
        if root_moves.len() == 1 {
            return SearchResult {
                best_move: Some(root_moves[0]),
                score_cp: evaluate(board, genome),
                depth: 1,
                nodes: 1,
            };
        }

        let mut rng = SplitMix64::new(limits.seed ^ board.hash);

        // Optional pedagogical blunder for lower difficulty grades
        if limits.blunder_chance > 0.0 && (rng.next_f64() as f32) < limits.blunder_chance {
            let pick = root_moves[(rng.next_u64() as usize) % root_moves.len()];
            return SearchResult {
                best_move: Some(pick),
                score_cp: evaluate(board, genome),
                depth: 1,
                nodes: root_moves.len() as u64,
            };
        }

        let mut best_move = root_moves[0];
        let mut best_score = -INF_SCORE;
        let mut completed_depth = 0u8;

        for depth in 1..=limits.max_depth.clamp(1, 20) {
            let mut alpha = -INF_SCORE;
            let beta = INF_SCORE;
            let mut iter_best_move = best_move;
            let mut iter_best_score = -INF_SCORE;

            self.order_moves(board, &mut root_moves, Some(best_move), 0, genome);

            for (i, &mv) in root_moves.iter().enumerate() {
                let undo = board.make_move(mv);
                let mut score = if i == 0 {
                    -self.negamax(board, depth - 1, -beta, -alpha, 1, genome, true)
                } else {
                    let s = -self.negamax(board, depth - 1, -alpha - 1, -alpha, 1, genome, true);
                    if s > alpha && !self.aborted {
                        -self.negamax(board, depth - 1, -beta, -alpha, 1, genome, true)
                    } else {
                        s
                    }
                };
                board.unmake_move(mv, undo);

                if self.aborted {
                    break;
                }

                // Apply subtle root jitter for lower/mid difficulties (never overriding forced mate)
                if limits.jitter_cp > 0 && score.abs() < MATE_SCORE - 500 {
                    let j = ((rng.next_f64() * 2.0 - 1.0) * (limits.jitter_cp as f64)) as i32;
                    score += j;
                }

                if score > iter_best_score {
                    iter_best_score = score;
                    iter_best_move = mv;
                    if score > alpha {
                        alpha = score;
                    }
                }
            }

            if self.aborted {
                break;
            }
            best_move = iter_best_move;
            best_score = iter_best_score;
            completed_depth = depth;

            if best_score.abs() >= MATE_SCORE - 100 {
                break;
            }
        }

        SearchResult {
            best_move: Some(best_move),
            score_cp: best_score,
            depth: completed_depth,
            nodes: self.nodes,
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn negamax(
        &mut self,
        board: &mut Board,
        mut depth: u8,
        mut alpha: i32,
        beta: i32,
        ply: usize,
        genome: &PersonalityGenome,
        allow_null: bool,
    ) -> i32 {
        self.nodes += 1;
        if self.nodes >= self.max_nodes {
            self.aborted = true;
            return 0;
        }

        if ply >= 60 {
            return evaluate(board, genome);
        }

        if board.halfmove_clock >= 100 || board.is_threefold_repetition() {
            return -(genome.contempt_cp as i32);
        }

        let in_check = board.in_check(board.side_to_move);
        if in_check && depth < 18 {
            depth += 1; // Check extension
        }

        if depth == 0 {
            return self.quiescence(board, alpha, beta, 0, genome);
        }

        let orig_alpha = alpha;
        let mut tt_move = None;
        if let Some(entry) = self.tt.probe(board.hash) {
            tt_move = entry.best_move;
            if entry.depth >= depth as i8 {
                let s = entry.score;
                match entry.flag {
                    TTFlag::Exact => return s,
                    TTFlag::Lower if s >= beta => return s,
                    TTFlag::Upper if s <= alpha => return s,
                    _ => {}
                }
            }
        }

        // Null-move pruning (skip if in check or very low material)
        if allow_null && !in_check && depth >= 3 && board.occ[board.side_to_move.idx()].count_ones() > 4 {
            let saved_ep = board.ep_square;
            let saved_ep_pawn = board.ep_pawn_sq;
            let saved_hash = board.hash;
            board.ep_square = None;
            board.ep_pawn_sq = None;
            board.side_to_move = board.side_to_move.opposite();
            board.recompute_hash();

            let r = if depth >= 6 { 3 } else { 2 };
            let null_score = -self.negamax(board, depth.saturating_sub(1 + r), -beta, -beta + 1, ply + 1, genome, false);

            board.side_to_move = board.side_to_move.opposite();
            board.ep_square = saved_ep;
            board.ep_pawn_sq = saved_ep_pawn;
            board.hash = saved_hash;

            if self.aborted {
                return 0;
            }
            if null_score >= beta {
                return beta;
            }
        }

        let mut moves = board.generate_legal_moves();
        if moves.is_empty() {
            return if in_check { -MATE_SCORE + ply as i32 } else { -(genome.contempt_cp as i32) };
        }

        self.order_moves(board, &mut moves, tt_move, ply, genome);

        let mut best_move = moves[0];
        let mut best_score = -INF_SCORE;
        let them_occ = board.occ[board.side_to_move.opposite().idx()];

        for (i, &mv) in moves.iter().enumerate() {
            let is_tactical = mv.promo.is_some()
                || mv.flags == FLAG_EN_PASSANT
                || mv.flags == FLAG_RIFLE
                || them_occ.get(mv.to);

            let undo = board.make_move(mv);

            let score = if i == 0 {
                -self.negamax(board, depth - 1, -beta, -alpha, ply + 1, genome, true)
            } else {
                // Late Move Reduction (LMR) for quiet late moves
                let mut reduction = 0u8;
                if depth >= 3 && i >= 4 && !in_check && !is_tactical {
                    reduction = 1;
                }
                let mut s = -self.negamax(
                    board,
                    depth - 1 - reduction,
                    -alpha - 1,
                    -alpha,
                    ply + 1,
                    genome,
                    true,
                );
                if s > alpha && reduction > 0 && !self.aborted {
                    s = -self.negamax(board, depth - 1, -alpha - 1, -alpha, ply + 1, genome, true);
                }
                if s > alpha && s < beta && !self.aborted {
                    s = -self.negamax(board, depth - 1, -beta, -alpha, ply + 1, genome, true);
                }
                s
            };

            board.unmake_move(mv, undo);

            if self.aborted {
                return 0;
            }

            if score > best_score {
                best_score = score;
                best_move = mv;
                if score > alpha {
                    alpha = score;
                    if alpha >= beta {
                        if !is_tactical && ply < 64 {
                            self.killers[ply][1] = self.killers[ply][0];
                            self.killers[ply][0] = Some(mv);
                            let h = &mut self.history[board.side_to_move.idx()][mv.to as usize];
                            *h = (*h + (depth as i32) * (depth as i32)).min(100_000);
                        }
                        break;
                    }
                }
            }
        }

        let flag = if best_score <= orig_alpha {
            TTFlag::Upper
        } else if best_score >= beta {
            TTFlag::Lower
        } else {
            TTFlag::Exact
        };
        self.tt.store(board.hash, Some(best_move), best_score, depth as i8, flag);
        best_score
    }

    fn quiescence(
        &mut self,
        board: &mut Board,
        mut alpha: i32,
        beta: i32,
        qply: u8,
        genome: &PersonalityGenome,
    ) -> i32 {
        self.nodes += 1;
        if self.nodes >= self.max_nodes {
            self.aborted = true;
            return 0;
        }

        let stand_pat = evaluate(board, genome);
        if stand_pat >= beta || qply >= 6 {
            return stand_pat;
        }
        if stand_pat > alpha {
            alpha = stand_pat;
        }

        let mut tactical = board.generate_tactical_moves();
        if tactical.is_empty() {
            return stand_pat;
        }
        self.order_moves(board, &mut tactical, None, 63, genome);

        for mv in tactical {
            let undo = board.make_move(mv);
            let score = -self.quiescence(board, -beta, -alpha, qply + 1, genome);
            board.unmake_move(mv, undo);

            if self.aborted {
                return 0;
            }
            if score >= beta {
                return beta;
            }
            if score > alpha {
                alpha = score;
            }
        }
        alpha
    }

    fn order_moves(
        &self,
        board: &Board,
        moves: &mut [Move],
        tt_move: Option<Move>,
        ply: usize,
        genome: &PersonalityGenome,
    ) {
        let side = board.side_to_move.idx();
        let killers = if ply < 64 { self.killers[ply] } else { [None, None] };

        moves.sort_by_cached_key(|&mv| {
            let mut prio = 0i32;
            if Some(mv) == tt_move {
                return std::cmp::Reverse(1_000_000);
            }
            if let Some(promo) = mv.promo {
                prio += 500_000 + genome.piece_value(promo);
            }
            if mv.flags == FLAG_RIFLE {
                if let Some(victim) = board.mailbox[mv.to as usize] {
                    prio += 420_000 + genome.piece_value(victim.kind) * 10;
                }
            } else if let Some(victim) = board.mailbox[mv.to as usize] {
                let attacker_val = board.mailbox[mv.from as usize]
                    .map(|p| genome.piece_value(p.kind))
                    .unwrap_or(100);
                prio += 300_000 + genome.piece_value(victim.kind) * 10 - attacker_val;
            } else if mv.flags == FLAG_EN_PASSANT {
                prio += 300_900;
            } else {
                if Some(mv) == killers[0] {
                    prio += 200_000;
                } else if Some(mv) == killers[1] {
                    prio += 190_000;
                }
                prio += self.history[side][mv.to as usize];
            }
            std::cmp::Reverse(prio)
        });
    }
}
