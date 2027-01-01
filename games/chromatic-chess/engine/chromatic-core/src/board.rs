use crate::bitboard::Bitboard;
use crate::layout::{SplitMix64, VariantConfig};
use crate::piece::{Color, Piece, PieceKind, NUM_PIECE_KINDS};
use crate::topology::{HexGrid, RectGrid, Topology};
use std::sync::OnceLock;

pub const FLAG_NORMAL: u8 = 0;
pub const FLAG_DOUBLE_PAWN: u8 = 1;
pub const FLAG_EN_PASSANT: u8 = 2;
pub const FLAG_CASTLE_KING: u8 = 3;
pub const FLAG_CASTLE_QUEEN: u8 = 4;
pub const FLAG_RIFLE: u8 = 5; // Archer captures `to` without leaving `from`

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Move {
    pub from: u8,
    pub to: u8,
    pub flags: u8,
    pub promo: Option<PieceKind>,
}

impl Move {
    #[inline]
    pub const fn new(from: u8, to: u8) -> Self {
        Self { from, to, flags: FLAG_NORMAL, promo: None }
    }

    #[inline]
    pub const fn with_flags(from: u8, to: u8, flags: u8) -> Self {
        Self { from, to, flags, promo: None }
    }

    #[inline]
    pub const fn promotion(from: u8, to: u8, promo: PieceKind) -> Self {
        Self { from, to, flags: FLAG_NORMAL, promo: Some(promo) }
    }

    #[inline]
    pub const fn is_castle(self) -> bool {
        self.flags == FLAG_CASTLE_KING || self.flags == FLAG_CASTLE_QUEEN
    }

    #[inline]
    pub const fn is_rifle(self) -> bool {
        self.flags == FLAG_RIFLE
    }
}

/// Generalized castling rights storing the initial rook file for Chess960 / arbitrary width support.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct CastlingRights {
    /// Option<u8> = rook file on back rank (0..width-1) if castling right is still intact.
    pub kingside_rook: [Option<u8>; 2],
    pub queenside_rook: [Option<u8>; 2],
}

impl Default for CastlingRights {
    fn default() -> Self {
        Self {
            kingside_rook: [None, None],
            queenside_rook: [None, None],
        }
    }
}

impl CastlingRights {
    #[inline]
    pub fn mask_u8(&self) -> u8 {
        let mut m = 0u8;
        if self.kingside_rook[0].is_some() { m |= 1; }
        if self.queenside_rook[0].is_some() { m |= 2; }
        if self.kingside_rook[1].is_some() { m |= 4; }
        if self.queenside_rook[1].is_some() { m |= 8; }
        m
    }
}

#[derive(Clone, Copy, Debug)]
pub struct UndoInfo {
    pub captured: Option<Piece>,
    pub captured_sq: u8,
    pub castling: CastlingRights,
    pub ep_square: Option<u8>,
    pub ep_pawn_sq: Option<u8>,
    pub halfmove_clock: u16,
    pub hash: u64,
    pub castle_rook_from: u8,
    pub castle_rook_to: u8,
    pub castle_king_to: u8,
}

pub struct ZobristKeys {
    pub piece: [[[u64; 256]; NUM_PIECE_KINDS]; 2],
    pub side: u64,
    pub castling: [u64; 16],
    pub ep_file: [u64; 17],
}

pub fn zobrist() -> &'static ZobristKeys {
    static KEYS: OnceLock<ZobristKeys> = OnceLock::new();
    KEYS.get_or_init(|| {
        let mut rng = SplitMix64::new(0xC40A_71CC_C4E5_5001);
        let mut piece = [[[0u64; 256]; NUM_PIECE_KINDS]; 2];
        for c in 0..2 {
            for k in 0..NUM_PIECE_KINDS {
                for sq in 0..256 {
                    piece[c][k][sq] = rng.next_u64();
                }
            }
        }
        let side = rng.next_u64();
        let mut castling = [0u64; 16];
        for item in &mut castling {
            *item = rng.next_u64();
        }
        let mut ep_file = [0u64; 17];
        for item in &mut ep_file {
            *item = rng.next_u64();
        }
        ZobristKeys { piece, side, castling, ep_file }
    })
}

#[derive(Clone, Debug)]
pub struct Board {
    pub grid: RectGrid,
    pub hex: Option<HexGrid>,
    pub config: VariantConfig,
    pub mailbox: [Option<Piece>; 256],
    pub piece_bb: [[Bitboard; NUM_PIECE_KINDS]; 2],
    pub occ: [Bitboard; 2],
    pub all_occ: Bitboard,
    pub king_sq: [u8; 2],
    pub side_to_move: Color,
    pub castling: CastlingRights,
    pub ep_square: Option<u8>,
    pub ep_pawn_sq: Option<u8>,
    pub halfmove_clock: u16,
    pub fullmove_number: u16,
    pub hash: u64,
    pub history_hashes: Vec<u64>,
}

impl Board {
    pub fn from_config(config: VariantConfig) -> Self {
        let grid = RectGrid::new(config.width, config.height);
        let hex = if config.is_hex {
            Some(HexGrid::new(config.hex_radius))
        } else {
            None
        };
        let mut board = Self {
            grid,
            hex: hex.clone(),
            config: config.clone(),
            mailbox: [None; 256],
            piece_bb: [[Bitboard::EMPTY; NUM_PIECE_KINDS]; 2],
            occ: [Bitboard::EMPTY; 2],
            all_occ: Bitboard::EMPTY,
            king_sq: [0, 0],
            side_to_move: Color::White,
            castling: CastlingRights::default(),
            ep_square: None,
            ep_pawn_sq: None,
            halfmove_clock: 0,
            fullmove_number: 1,
            hash: 0,
            history_hashes: Vec::with_capacity(128),
        };

        if let Some(hg) = &hex {
            board.setup_hex_position(hg, config.id == "hex-chromatic");
            board.recompute_hash();
            board.history_hashes.push(board.hash);
            return board;
        }

        let w = grid.width;
        let h = grid.height;

        // Place back ranks & pawn ranks
        for f in 0..w {
            let kind = config.back_rank[f as usize];
            let w_sq = f; // rank 0
            let b_sq = (h - 1) * w + f; // rank h-1
            board.put_piece(w_sq, Piece { color: Color::White, kind });
            board.put_piece(b_sq, Piece { color: Color::Black, kind });

            let wp_sq = w + f; // rank 1
            let bp_sq = (h - 2) * w + f; // rank h-2
            board.put_piece(wp_sq, Piece { color: Color::White, kind: PieceKind::Pawn });
            board.put_piece(bp_sq, Piece { color: Color::Black, kind: PieceKind::Pawn });
        }

        // Detect generalized castling rooks relative to King file
        if config.enable_castling {
            let kf = board.grid.coords(board.king_sq[0]).0;
            // Find outermost rook-like (Rook or Empress) on left (queenside) and right (kingside)
            let q_rook = (0..kf).find(|&f| {
                matches!(config.back_rank[f as usize], PieceKind::Rook | PieceKind::Empress)
            });
            let k_rook = ((kf + 1)..w).rev().find(|&f| {
                matches!(config.back_rank[f as usize], PieceKind::Rook | PieceKind::Empress)
            });
            board.castling.queenside_rook = [q_rook, q_rook];
            board.castling.kingside_rook = [k_rook, k_rook];
        }

        board.recompute_hash();
        board.history_hashes.push(board.hash);
        board
    }

    /// Places authentic Gliński's Hexagonal Chess (or Chromatic Exotic Hex) pieces on a radius-5 91-hex board.
    fn setup_hex_position(&mut self, hg: &HexGrid, exotic: bool) {
        use PieceKind::*;
        let officers: [(i8, i8, PieceKind); 9] = if exotic {
            [
                (0, -5, Archbishop),
                (0, -4, Jester),
                (0, -3, Archer),
                (-1, -4, Queen),
                (1, -5, King),
                (-2, -3, Marshal),
                (2, -5, Chancellor),
                (-3, -2, Empress),
                (3, -5, Rook),
            ]
        } else {
            [
                (0, -5, Bishop),
                (0, -4, Bishop),
                (0, -3, Bishop),
                (-1, -4, Queen),
                (1, -5, King),
                (-2, -3, Knight),
                (2, -5, Knight),
                (-3, -2, Rook),
                (3, -5, Rook),
            ]
        };

        let pawns: [(i8, i8); 9] = [
            (-4, -1), (-3, -1), (-2, -1), (-1, -1), (0, -1),
            (1, -2), (2, -3), (3, -4), (4, -5),
        ];

        for (q, r, kind) in officers {
            if let Some(wsq) = hg.sq_from_qr(q, r) {
                self.put_piece(wsq, Piece { color: Color::White, kind });
            }
            if let Some(bsq) = hg.sq_from_qr(q, -q - r) {
                self.put_piece(bsq, Piece { color: Color::Black, kind });
            }
        }
        for (q, r) in pawns {
            if let Some(wsq) = hg.sq_from_qr(q, r) {
                self.put_piece(wsq, Piece { color: Color::White, kind: Pawn });
            }
            if let Some(bsq) = hg.sq_from_qr(q, -q - r) {
                self.put_piece(bsq, Piece { color: Color::Black, kind: Pawn });
            }
        }
    }

    #[inline]
    pub fn num_squares(&self) -> usize {
        if let Some(hg) = &self.hex {
            hg.num_squares()
        } else {
            self.grid.num_squares()
        }
    }

    #[inline]
    pub fn is_hex(&self) -> bool {
        self.hex.is_some()
    }

    #[inline]
    pub fn put_piece(&mut self, sq: u8, piece: Piece) {
        self.mailbox[sq as usize] = Some(piece);
        let c = piece.color.idx();
        let k = piece.kind.idx();
        self.piece_bb[c][k].set(sq);
        self.occ[c].set(sq);
        self.all_occ.set(sq);
        if piece.kind == PieceKind::King {
            self.king_sq[c] = sq;
        }
    }

    #[inline]
    pub fn remove_piece(&mut self, sq: u8) -> Option<Piece> {
        if let Some(piece) = self.mailbox[sq as usize].take() {
            let c = piece.color.idx();
            let k = piece.kind.idx();
            self.piece_bb[c][k].clear(sq);
            self.occ[c].clear(sq);
            self.all_occ.clear(sq);
            Some(piece)
        } else {
            None
        }
    }

    pub fn recompute_hash(&mut self) {
        let keys = zobrist();
        let mut h = 0u64;
        for sq in 0..self.num_squares() {
            if let Some(p) = self.mailbox[sq] {
                h ^= keys.piece[p.color.idx()][p.kind.idx()][sq];
            }
        }
        if self.side_to_move == Color::Black {
            h ^= keys.side;
        }
        h ^= keys.castling[self.castling.mask_u8() as usize];
        if let Some(ep) = self.ep_square {
            let f = if let Some(hg) = &self.hex {
                hg.file_rank(ep).0
            } else {
                self.grid.coords(ep).0
            };
            h ^= keys.ep_file[(f as usize).min(16)];
        }
        self.hash = h;
    }

    /// Computes destination files for generalized castling (standard g/f & c/d on 8x8).
    #[inline]
    pub fn castle_targets(&self, color: Color, kingside: bool) -> Option<(u8, u8, u8)> {
        let c = color.idx();
        let rook_file = if kingside {
            self.castling.kingside_rook[c]?
        } else {
            self.castling.queenside_rook[c]?
        };
        let rank = if color == Color::White { 0 } else { self.grid.height - 1 };
        let w = self.grid.width;
        let king_sq = self.king_sq[c];
        let (kf, kr) = self.grid.coords(king_sq);
        if kr != rank {
            return None;
        }
        let rook_sq = rank * w + rook_file;
        let stride = if w == 8 { 2 } else { (w / 4).max(2) };
        let (k_dest_f, r_dest_f) = if kingside {
            let kd = (kf + stride).min(w - 2);
            (kd, kd - 1)
        } else {
            let kd = kf.saturating_sub(stride).max(1);
            (kd, kd + 1)
        };
        Some((rook_sq, rank * w + k_dest_f, rank * w + r_dest_f))
    }

    pub fn make_move(&mut self, mv: Move) -> UndoInfo {
        let keys = zobrist();
        let us = self.side_to_move;
        let them = us.opposite();
        let prev_castling = self.castling;
        let prev_ep = self.ep_square;
        let prev_ep_pawn = self.ep_pawn_sq;
        let prev_halfmove = self.halfmove_clock;
        let prev_hash = self.hash;

        // XOR out old castling & ep
        self.hash ^= keys.castling[self.castling.mask_u8() as usize];
        if let Some(ep) = self.ep_square {
            let f = if let Some(hg) = &self.hex {
                hg.file_rank(ep).0
            } else {
                self.grid.coords(ep).0
            };
            self.hash ^= keys.ep_file[(f as usize).min(16)];
        }
        self.ep_square = None;
        self.ep_pawn_sq = None;

        let mut captured = None;
        let mut captured_sq = mv.to;
        let mut castle_rook_from = 0u8;
        let mut castle_rook_to = 0u8;
        let mut castle_king_to = mv.to;

        if mv.flags == FLAG_RIFLE {
            // Archer rifle capture: target at `mv.to` is removed, shooter stays on `mv.from`
            if let Some(cap) = self.remove_piece(mv.to) {
                self.hash ^= keys.piece[cap.color.idx()][cap.kind.idx()][mv.to as usize];
                captured = Some(cap);
            }
            self.halfmove_clock = 0;
        } else if mv.is_castle() {
            let kingside = mv.flags == FLAG_CASTLE_KING;
            let (rook_sq, k_dest, r_dest) = self
                .castle_targets(us, kingside)
                .expect("valid castle move");
            castle_rook_from = rook_sq;
            castle_rook_to = r_dest;
            castle_king_to = k_dest;

            let king_piece = self.remove_piece(mv.from).expect("king present");
            self.hash ^= keys.piece[us.idx()][king_piece.kind.idx()][mv.from as usize];
            let rook_piece = self.remove_piece(rook_sq).expect("rook present");
            self.hash ^= keys.piece[us.idx()][rook_piece.kind.idx()][rook_sq as usize];

            self.put_piece(k_dest, king_piece);
            self.hash ^= keys.piece[us.idx()][king_piece.kind.idx()][k_dest as usize];
            self.put_piece(r_dest, rook_piece);
            self.hash ^= keys.piece[us.idx()][rook_piece.kind.idx()][r_dest as usize];

            self.castling.kingside_rook[us.idx()] = None;
            self.castling.queenside_rook[us.idx()] = None;
            self.halfmove_clock += 1;
        } else {
            let moving = self.remove_piece(mv.from).expect("moving piece present");
            self.hash ^= keys.piece[us.idx()][moving.kind.idx()][mv.from as usize];

            if mv.flags == FLAG_EN_PASSANT {
                let ep_victim = prev_ep_pawn.expect("ep victim square");
                captured_sq = ep_victim;
                if let Some(cap) = self.remove_piece(ep_victim) {
                    self.hash ^= keys.piece[cap.color.idx()][cap.kind.idx()][ep_victim as usize];
                    captured = Some(cap);
                }
            } else if let Some(cap) = self.remove_piece(mv.to) {
                self.hash ^= keys.piece[cap.color.idx()][cap.kind.idx()][mv.to as usize];
                captured = Some(cap);
            }

            let placed_kind = mv.promo.unwrap_or(moving.kind);
            self.put_piece(mv.to, Piece { color: us, kind: placed_kind });
            self.hash ^= keys.piece[us.idx()][placed_kind.idx()][mv.to as usize];

            if moving.kind == PieceKind::Pawn || captured.is_some() {
                self.halfmove_clock = 0;
            } else {
                self.halfmove_clock += 1;
            }

            // En passant setup for double/multi-step pawn push
            if mv.flags == FLAG_DOUBLE_PAWN {
                if let Some(hg) = &self.hex {
                    let dir = if us == Color::White { 1i8 } else { -1i8 };
                    if let Some(ep_sq) = hg.step_qr(mv.from, 0, dir) {
                        if ep_sq != mv.to {
                            self.ep_square = Some(ep_sq);
                            self.ep_pawn_sq = Some(mv.to);
                            let (ef, _) = hg.file_rank(ep_sq);
                            self.hash ^= keys.ep_file[(ef as usize).min(16)];
                        }
                    }
                } else {
                    let (ff, fr) = self.grid.coords(mv.from);
                    let (_, tr) = self.grid.coords(mv.to);
                    let ep_r = if us == Color::White { fr + 1 } else { fr - 1 };
                    if ep_r != tr {
                        let ep_sq = ep_r * self.grid.width + ff;
                        self.ep_square = Some(ep_sq);
                        self.ep_pawn_sq = Some(mv.to);
                        self.hash ^= keys.ep_file[(ff as usize).min(16)];
                    }
                }
            }

            // Update castling rights if King or Rook moved/captured
            if moving.kind == PieceKind::King {
                self.castling.kingside_rook[us.idx()] = None;
                self.castling.queenside_rook[us.idx()] = None;
            }
            self.revoke_rook_castle_at(mv.from);
            self.revoke_rook_castle_at(mv.to);
        }

        // Revoke castle if rifle shot killed a rook
        if mv.flags == FLAG_RIFLE {
            self.revoke_rook_castle_at(mv.to);
        }

        self.hash ^= keys.castling[self.castling.mask_u8() as usize];
        self.side_to_move = them;
        self.hash ^= keys.side;
        if us == Color::Black {
            self.fullmove_number += 1;
        }
        self.history_hashes.push(self.hash);

        UndoInfo {
            captured,
            captured_sq,
            castling: prev_castling,
            ep_square: prev_ep,
            ep_pawn_sq: prev_ep_pawn,
            halfmove_clock: prev_halfmove,
            hash: prev_hash,
            castle_rook_from,
            castle_rook_to,
            castle_king_to,
        }
    }

    #[inline]
    fn revoke_rook_castle_at(&mut self, sq: u8) {
        if self.hex.is_some() {
            return;
        }
        let (f, r) = self.grid.coords(sq);
        if r == 0 {
            if self.castling.kingside_rook[0] == Some(f) {
                self.castling.kingside_rook[0] = None;
            }
            if self.castling.queenside_rook[0] == Some(f) {
                self.castling.queenside_rook[0] = None;
            }
        } else if r == self.grid.height - 1 {
            if self.castling.kingside_rook[1] == Some(f) {
                self.castling.kingside_rook[1] = None;
            }
            if self.castling.queenside_rook[1] == Some(f) {
                self.castling.queenside_rook[1] = None;
            }
        }
    }

    pub fn unmake_move(&mut self, mv: Move, undo: UndoInfo) {
        self.history_hashes.pop();
        self.side_to_move = self.side_to_move.opposite();
        let us = self.side_to_move;
        if us == Color::Black {
            self.fullmove_number = self.fullmove_number.saturating_sub(1);
        }

        if mv.flags == FLAG_RIFLE {
            if let Some(cap) = undo.captured {
                self.put_piece(undo.captured_sq, cap);
            }
        } else if mv.is_castle() {
            let king_piece = self.remove_piece(undo.castle_king_to).expect("king at dest");
            let rook_piece = self.remove_piece(undo.castle_rook_to).expect("rook at dest");
            self.put_piece(mv.from, king_piece);
            self.put_piece(undo.castle_rook_from, rook_piece);
        } else {
            let moved = self.remove_piece(mv.to).expect("moved piece at to");
            let orig_kind = if mv.promo.is_some() { PieceKind::Pawn } else { moved.kind };
            self.put_piece(mv.from, Piece { color: us, kind: orig_kind });
            if let Some(cap) = undo.captured {
                self.put_piece(undo.captured_sq, cap);
            }
        }

        self.castling = undo.castling;
        self.ep_square = undo.ep_square;
        self.ep_pawn_sq = undo.ep_pawn_sq;
        self.halfmove_clock = undo.halfmove_clock;
        self.hash = undo.hash;
    }

    pub fn is_threefold_repetition(&self) -> bool {
        let current = self.hash;
        let mut count = 0usize;
        let limit = (self.halfmove_clock as usize) + 1;
        for &h in self.history_hashes.iter().rev().take(limit) {
            if h == current {
                count += 1;
                if count >= 3 {
                    return true;
                }
            }
        }
        false
    }
}
