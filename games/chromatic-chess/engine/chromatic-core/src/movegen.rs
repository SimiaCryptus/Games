use crate::board::{
    Board, Move, FLAG_CASTLE_KING, FLAG_CASTLE_QUEEN, FLAG_DOUBLE_PAWN, FLAG_EN_PASSANT, FLAG_RIFLE,
};
use crate::piece::{expand_dirs, piece_atoms, Color, MoveAtom, MoveMode, PieceKind};
use crate::topology::{HexGrid, Topology, HEX_DIAG_DIRS, HEX_KNIGHT_DIRS, HEX_ORTHO_DIRS};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum GameStatus {
    Ongoing,
    Checkmate(Color), // Winner color
    Stalemate,
    DrawFiftyMove,
    DrawRepetition,
    DrawInsufficientMaterial,
}

impl Board {
    /// Checks whether `sq` is attacked by any piece of color `by_color`.
    pub fn is_square_attacked(&self, sq: u8, by_color: Color) -> bool {
        if let Some(hg) = &self.hex {
            return self.is_hex_square_attacked(hg, sq, by_color);
        }
        let c = by_color.idx();
        let (sf, sr) = self.grid.coords(sq);

        // 1. Pawn attacks (reverse direction from target square)
        let pawn_src_r = sr as i16 - by_color.forward_dir();
        if pawn_src_r >= 0 && pawn_src_r < self.grid.height as i16 {
            for df in [-1i16, 1i16] {
                if let Some(psq) = self.grid.sq_index(sf as i16 + df, pawn_src_r) {
                    if self.piece_bb[c][PieceKind::Pawn.idx()].get(psq) {
                        return true;
                    }
                }
            }
        }

        // 2. Adjacent 1-step attackers: King, Jester (adjacent capture)
        let adj_attackers = self.piece_bb[c][PieceKind::King.idx()]
            | self.piece_bb[c][PieceKind::Jester.idx()];
        if !adj_attackers.is_empty() {
            for dr in -1..=1 {
                for df in -1..=1 {
                    if dr == 0 && df == 0 { continue; }
                    if let Some(nsq) = self.grid.sq_index(sf as i16 + df, sr as i16 + dr) {
                        if adj_attackers.get(nsq) {
                            return true;
                        }
                    }
                }
            }
        }

        // 3. Knight-leaper attackers: Knight, Amazon, Chancellor, Archbishop, Marshal
        let knight_attackers = self.piece_bb[c][PieceKind::Knight.idx()]
            | self.piece_bb[c][PieceKind::Amazon.idx()]
            | self.piece_bb[c][PieceKind::Chancellor.idx()]
            | self.piece_bb[c][PieceKind::Archbishop.idx()]
            | self.piece_bb[c][PieceKind::Marshal.idx()];
        if !knight_attackers.is_empty() {
            const KNIGHT_OFFSETS: [(i16, i16); 8] = [
                (1, 2), (2, 1), (-1, 2), (-2, 1),
                (1, -2), (2, -1), (-1, -2), (-2, -1),
            ];
            for (df, dr) in KNIGHT_OFFSETS {
                if let Some(nsq) = self.grid.sq_index(sf as i16 + df, sr as i16 + dr) {
                    if knight_attackers.get(nsq) {
                        return true;
                    }
                }
            }
        }

        // 4. Orthogonal sliders & hoppers: Rook, Queen, Amazon, Chancellor, Empress (slider + cannon), Marshal (dist<=3)
        let ortho_full = self.piece_bb[c][PieceKind::Rook.idx()]
            | self.piece_bb[c][PieceKind::Queen.idx()]
            | self.piece_bb[c][PieceKind::Amazon.idx()]
            | self.piece_bb[c][PieceKind::Chancellor.idx()]
            | self.piece_bb[c][PieceKind::Empress.idx()];
        let marshal_bb = self.piece_bb[c][PieceKind::Marshal.idx()];
        let empress_bb = self.piece_bb[c][PieceKind::Empress.idx()];

        if !ortho_full.is_empty() || !marshal_bb.is_empty() {
            const ORTHO_DIRS: [(i16, i16); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
            for (df, dr) in ORTHO_DIRS {
                let mut f = sf as i16 + df;
                let mut r = sr as i16 + dr;
                let mut dist = 1u8;
                let mut screens = 0u8;
                while let Some(nsq) = self.grid.sq_index(f, r) {
                    if self.all_occ.get(nsq) {
                        if screens == 0 {
                            if ortho_full.get(nsq) || (dist <= 3 && marshal_bb.get(nsq)) {
                                return true;
                            }
                            if empress_bb.is_empty() {
                                break;
                            }
                            screens = 1;
                        } else {
                            // Behind 1 screen: Empress cannon hopper captures!
                            if empress_bb.get(nsq) {
                                return true;
                            }
                            break;
                        }
                    }
                    f += df;
                    r += dr;
                    dist = dist.saturating_add(1);
                }
            }
        }

        // 5. Diagonal sliders & rifle: Bishop, Queen, Amazon, Archbishop, Archer (rifle dist<=3), Empress (dist<=2), Marshal (dist<=3)
        let diag_full = self.piece_bb[c][PieceKind::Bishop.idx()]
            | self.piece_bb[c][PieceKind::Queen.idx()]
            | self.piece_bb[c][PieceKind::Amazon.idx()]
            | self.piece_bb[c][PieceKind::Archbishop.idx()];
        let archer_bb = self.piece_bb[c][PieceKind::Archer.idx()];

        if !diag_full.is_empty() || !archer_bb.is_empty() || !empress_bb.is_empty() || !marshal_bb.is_empty() {
            const DIAG_DIRS: [(i16, i16); 4] = [(1, 1), (1, -1), (-1, 1), (-1, -1)];
            for (df, dr) in DIAG_DIRS {
                let mut f = sf as i16 + df;
                let mut r = sr as i16 + dr;
                let mut dist = 1u8;
                while let Some(nsq) = self.grid.sq_index(f, r) {
                    if self.all_occ.get(nsq) {
                        if diag_full.get(nsq)
                            || (dist <= 3 && (archer_bb.get(nsq) || marshal_bb.get(nsq)))
                            || (dist <= 2 && empress_bb.get(nsq))
                        {
                            return true;
                        }
                        break;
                    }
                    f += df;
                    r += dr;
                    dist = dist.saturating_add(1);
                }
            }
        }

        false
    }

    /// Attack detection on flat-topped Gliński hexagonal boards (6 ortho + 6 diag + 12 knight leaps).
    fn is_hex_square_attacked(&self, hg: &HexGrid, sq: u8, by_color: Color) -> bool {
        let c = by_color.idx();

        // 1. Hex Pawn captures: White captures along (-1,+1) & (+1,0), so reverse is (+1,-1) & (-1,0)
        let pawn_rev: [(i8, i8); 2] = if by_color == Color::White {
            [(1, -1), (-1, 0)]
        } else {
            [(-1, 1), (1, 0)]
        };
        for (dq, dr) in pawn_rev {
            if let Some(psq) = hg.step_qr(sq, dq, dr) {
                if self.piece_bb[c][PieceKind::Pawn.idx()].get(psq) {
                    return true;
                }
            }
        }

        // 2. Hex King & Jester: 1 step along all 12 directions (6 ortho + 6 diag)
        let adj_att = self.piece_bb[c][PieceKind::King.idx()] | self.piece_bb[c][PieceKind::Jester.idx()];
        if !adj_att.is_empty() {
            for &(dq, dr) in HEX_ORTHO_DIRS.iter().chain(HEX_DIAG_DIRS.iter()) {
                if let Some(nsq) = hg.step_qr(sq, dq, dr) {
                    if adj_att.get(nsq) {
                        return true;
                    }
                }
            }
        }

        // 3. 12 Hex Knight jumps
        let kn_att = self.piece_bb[c][PieceKind::Knight.idx()]
            | self.piece_bb[c][PieceKind::Amazon.idx()]
            | self.piece_bb[c][PieceKind::Chancellor.idx()]
            | self.piece_bb[c][PieceKind::Archbishop.idx()]
            | self.piece_bb[c][PieceKind::Marshal.idx()];
        if !kn_att.is_empty() {
            for &(dq, dr) in &HEX_KNIGHT_DIRS {
                if let Some(nsq) = hg.step_qr(sq, dq, dr) {
                    if kn_att.get(nsq) {
                        return true;
                    }
                }
            }
        }

        // 4. 6 Hex Orthogonal rays (Rook, Queen, Amazon, Chancellor, Empress + Cannon, Marshal<=3)
        let ortho_full = self.piece_bb[c][PieceKind::Rook.idx()]
            | self.piece_bb[c][PieceKind::Queen.idx()]
            | self.piece_bb[c][PieceKind::Amazon.idx()]
            | self.piece_bb[c][PieceKind::Chancellor.idx()]
            | self.piece_bb[c][PieceKind::Empress.idx()];
        let marshal_bb = self.piece_bb[c][PieceKind::Marshal.idx()];
        let empress_bb = self.piece_bb[c][PieceKind::Empress.idx()];

        if !ortho_full.is_empty() || !marshal_bb.is_empty() {
            for &(dq, dr) in &HEX_ORTHO_DIRS {
                let mut cur = sq;
                let mut dist = 1u8;
                let mut screens = 0u8;
                while let Some(nsq) = hg.step_qr(cur, dq, dr) {
                    if self.all_occ.get(nsq) {
                        if screens == 0 {
                            if ortho_full.get(nsq) || (dist <= 3 && marshal_bb.get(nsq)) {
                                return true;
                            }
                            if empress_bb.is_empty() { break; }
                            screens = 1;
                        } else {
                            if empress_bb.get(nsq) { return true; }
                            break;
                        }
                    }
                    cur = nsq;
                    dist = dist.saturating_add(1);
                }
            }
        }

        // 5. 6 Hex Diagonal rays (Bishop, Queen, Amazon, Archbishop, Archer rifle<=3, Empress<=2, Marshal<=3)
        let diag_full = self.piece_bb[c][PieceKind::Bishop.idx()]
            | self.piece_bb[c][PieceKind::Queen.idx()]
            | self.piece_bb[c][PieceKind::Amazon.idx()]
            | self.piece_bb[c][PieceKind::Archbishop.idx()];
        let archer_bb = self.piece_bb[c][PieceKind::Archer.idx()];

        if !diag_full.is_empty() || !archer_bb.is_empty() || !empress_bb.is_empty() || !marshal_bb.is_empty() {
            for &(dq, dr) in &HEX_DIAG_DIRS {
                let mut cur = sq;
                let mut dist = 1u8;
                while let Some(nsq) = hg.step_qr(cur, dq, dr) {
                    if self.all_occ.get(nsq) {
                        if diag_full.get(nsq)
                            || (dist <= 3 && (archer_bb.get(nsq) || marshal_bb.get(nsq)))
                            || (dist <= 2 && empress_bb.get(nsq))
                        {
                            return true;
                        }
                        break;
                    }
                    cur = nsq;
                    dist = dist.saturating_add(1);
                }
            }
        }

        false
    }

    #[inline]
    pub fn in_check(&self, color: Color) -> bool {
        self.is_square_attacked(self.king_sq[color.idx()], color.opposite())
    }

    pub fn generate_pseudo_legal_moves(&self, out: &mut Vec<Move>) {
        out.clear();
        if let Some(hg) = &self.hex {
            self.gen_hex_pseudo_legal_moves(hg, out);
            return;
        }
        let us = self.side_to_move;
        let them = us.opposite();
        let us_occ = self.occ[us.idx()];
        let them_occ = self.occ[them.idx()];

        // Determine which friendly piece kinds exist for Jester's MimicFriendlyEmpty
        let has_jester = !self.piece_bb[us.idx()][PieceKind::Jester.idx()].is_empty();
        let mut mimic_kinds = Vec::new();
        if has_jester {
            for kind in PieceKind::ALL {
                if kind != PieceKind::Jester
                    && kind != PieceKind::Pawn
                    && !self.piece_bb[us.idx()][kind.idx()].is_empty()
                {
                    mimic_kinds.push(kind);
                }
            }
        }

        for sq in us_occ.iter() {
            let piece = self.mailbox[sq as usize].unwrap();
            match piece.kind {
                PieceKind::Pawn => self.gen_pawn_moves(sq, us, out),
                PieceKind::Jester => {
                    // 1. Adjacent 1-step captures
                    self.gen_atoms(sq, us, piece_atoms(PieceKind::Jester), us_occ, them_occ, false, out);
                    // 2. Void-Mimic: move to any empty square reachable by any friendly non-pawn piece
                    let mut seen_empty = crate::bitboard::Bitboard::EMPTY;
                    for &mk in &mimic_kinds {
                        self.gen_quiet_mimic_targets(sq, piece_atoms(mk), &mut seen_empty);
                    }
                    for to in seen_empty.iter() {
                        out.push(Move::new(sq, to));
                    }
                }
                kind => {
                    self.gen_atoms(sq, us, piece_atoms(kind), us_occ, them_occ, false, out);
                    if kind == PieceKind::King {
                        self.gen_castling_moves(us, out);
                    }
                }
            }
        }
    }

    fn gen_hex_pseudo_legal_moves(&self, hg: &HexGrid, out: &mut Vec<Move>) {
        let us = self.side_to_move;
        let them = us.opposite();
        let us_occ = self.occ[us.idx()];
        let them_occ = self.occ[them.idx()];

        let has_jester = !self.piece_bb[us.idx()][PieceKind::Jester.idx()].is_empty();
        let mut mimic_kinds = Vec::new();
        if has_jester {
            for kind in PieceKind::ALL {
                if kind != PieceKind::Jester
                    && kind != PieceKind::Pawn
                    && !self.piece_bb[us.idx()][kind.idx()].is_empty()
                {
                    mimic_kinds.push(kind);
                }
            }
        }

        for sq in us_occ.iter() {
            let piece = self.mailbox[sq as usize].unwrap();
            match piece.kind {
                PieceKind::Pawn => self.gen_hex_pawn_moves(hg, sq, us, out),
                PieceKind::Jester => {
                    // 1-step adjacent captures across all 12 hex neighbors
                    for &(dq, dr) in HEX_ORTHO_DIRS.iter().chain(HEX_DIAG_DIRS.iter()) {
                        if let Some(to) = hg.step_qr(sq, dq, dr) {
                            if them_occ.get(to) {
                                out.push(Move::new(sq, to));
                            }
                        }
                    }
                    // Void-mimic into empty squares reachable by any friendly piece
                    let mut seen = crate::bitboard::Bitboard::EMPTY;
                    for &mk in &mimic_kinds {
                        self.gen_hex_quiet_mimic(hg, sq, mk, &mut seen);
                    }
                    for to in seen.iter() {
                        out.push(Move::new(sq, to));
                    }
                }
                kind => self.gen_hex_piece_moves(hg, sq, kind, us_occ, them_occ, out),
            }
        }
    }

    fn gen_hex_pawn_moves(&self, hg: &HexGrid, sq: u8, us: Color, out: &mut Vec<Move>) {
        let dir: i8 = if us == Color::White { 1 } else { -1 };
        let them_occ = self.occ[us.opposite().idx()];
        let (q, r) = hg.qr(sq);

        // Starting chevron check for 2-step push
        let is_start = if us == Color::White {
            matches!(
                (q, r),
                (-4, -1) | (-3, -1) | (-2, -1) | (-1, -1) | (0, -1)
                    | (1, -2) | (2, -3) | (3, -4) | (4, -5)
            )
        } else {
            matches!(
                (q, r),
                (-4, 5) | (-3, 4) | (-2, 3) | (-1, 2) | (0, 1)
                    | (1, 1) | (2, 1) | (3, 1) | (4, 1)
            )
        };

        let is_promo = |to: u8| hg.step_qr(to, 0, dir).is_none();

        if let Some(one) = hg.step_qr(sq, 0, dir) {
            if !self.all_occ.get(one) {
                if is_promo(one) {
                    for &pk in &self.config.promotion_pool {
                        out.push(Move::promotion(sq, one, pk));
                    }
                } else {
                    out.push(Move::new(sq, one));
                    if is_start {
                        if let Some(two) = hg.step_qr(one, 0, dir) {
                            if !self.all_occ.get(two) {
                                out.push(Move::with_flags(sq, two, FLAG_DOUBLE_PAWN));
                            }
                        }
                    }
                }
            }
        }

        // Forward-flank captures
        let cap_dirs: [(i8, i8); 2] = if us == Color::White {
            [(-1, 1), (1, 0)]
        } else {
            [(1, -1), (-1, 0)]
        };
        for (dq, dr) in cap_dirs {
            if let Some(to) = hg.step_qr(sq, dq, dr) {
                if them_occ.get(to) {
                    if is_promo(to) {
                        for &pk in &self.config.promotion_pool {
                            out.push(Move::promotion(sq, to, pk));
                        }
                    } else {
                        out.push(Move::new(sq, to));
                    }
                } else if self.ep_square == Some(to) {
                    out.push(Move::with_flags(sq, to, FLAG_EN_PASSANT));
                }
            }
        }
    }

    fn gen_hex_rays(
        &self,
        hg: &HexGrid,
        sq: u8,
        dirs: &[(i8, i8)],
        max_dist: u8,
        quiet: bool,
        capture: bool,
        us_occ: crate::bitboard::Bitboard,
        them_occ: crate::bitboard::Bitboard,
        out: &mut Vec<Move>,
    ) {
        let limit = if max_dist == 0 { 16 } else { max_dist };
        for &(dq, dr) in dirs {
            let mut cur = sq;
            let mut step = 0u8;
            while step < limit {
                let Some(to) = hg.step_qr(cur, dq, dr) else { break };
                if us_occ.get(to) { break; }
                if them_occ.get(to) {
                    if capture { out.push(Move::new(sq, to)); }
                    break;
                } else if quiet {
                    out.push(Move::new(sq, to));
                }
                cur = to;
                step += 1;
            }
        }
    }

    fn gen_hex_piece_moves(
        &self,
        hg: &HexGrid,
        sq: u8,
        kind: PieceKind,
        us_occ: crate::bitboard::Bitboard,
        them_occ: crate::bitboard::Bitboard,
        out: &mut Vec<Move>,
    ) {
        use PieceKind::*;
        match kind {
            King => {
                for &(dq, dr) in HEX_ORTHO_DIRS.iter().chain(HEX_DIAG_DIRS.iter()) {
                    if let Some(to) = hg.step_qr(sq, dq, dr) {
                        if !us_occ.get(to) { out.push(Move::new(sq, to)); }
                    }
                }
            }
            Knight => {
                for &(dq, dr) in &HEX_KNIGHT_DIRS {
                    if let Some(to) = hg.step_qr(sq, dq, dr) {
                        if !us_occ.get(to) { out.push(Move::new(sq, to)); }
                    }
                }
            }
            Rook => self.gen_hex_rays(hg, sq, &HEX_ORTHO_DIRS, 0, true, true, us_occ, them_occ, out),
            Bishop => self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 0, true, true, us_occ, them_occ, out),
            Queen => {
                self.gen_hex_rays(hg, sq, &HEX_ORTHO_DIRS, 0, true, true, us_occ, them_occ, out);
                self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 0, true, true, us_occ, them_occ, out);
            }
            Amazon => {
                self.gen_hex_rays(hg, sq, &HEX_ORTHO_DIRS, 0, true, true, us_occ, them_occ, out);
                self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 0, true, true, us_occ, them_occ, out);
                for &(dq, dr) in &HEX_KNIGHT_DIRS {
                    if let Some(to) = hg.step_qr(sq, dq, dr) {
                        if !us_occ.get(to) { out.push(Move::new(sq, to)); }
                    }
                }
            }
            Chancellor => {
                self.gen_hex_rays(hg, sq, &HEX_ORTHO_DIRS, 0, true, true, us_occ, them_occ, out);
                for &(dq, dr) in &HEX_KNIGHT_DIRS {
                    if let Some(to) = hg.step_qr(sq, dq, dr) {
                        if !us_occ.get(to) { out.push(Move::new(sq, to)); }
                    }
                }
            }
            Archbishop => {
                self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 0, true, true, us_occ, them_occ, out);
                for &(dq, dr) in &HEX_KNIGHT_DIRS {
                    if let Some(to) = hg.step_qr(sq, dq, dr) {
                        if !us_occ.get(to) { out.push(Move::new(sq, to)); }
                    }
                }
            }
            Archer => {
                // Quiet diagonal slide + ranged diagonal rifle shot (dist<=3)
                self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 0, true, false, us_occ, them_occ, out);
                for &(dq, dr) in &HEX_DIAG_DIRS {
                    let mut cur = sq;
                    for _ in 0..3 {
                        let Some(to) = hg.step_qr(cur, dq, dr) else { break };
                        if self.all_occ.get(to) {
                            if them_occ.get(to) {
                                out.push(Move::with_flags(sq, to, FLAG_RIFLE));
                            }
                            break;
                        }
                        cur = to;
                    }
                }
            }
            Empress => {
                self.gen_hex_rays(hg, sq, &HEX_ORTHO_DIRS, 0, true, true, us_occ, them_occ, out);
                self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 2, true, true, us_occ, them_occ, out);
                // Orthogonal cannon-hopper capture over 1 screen
                for &(dq, dr) in &HEX_ORTHO_DIRS {
                    let mut cur = sq;
                    let mut jumped = false;
                    while let Some(to) = hg.step_qr(cur, dq, dr) {
                        if !jumped {
                            if self.all_occ.get(to) { jumped = true; }
                        } else if self.all_occ.get(to) {
                            if them_occ.get(to) { out.push(Move::new(sq, to)); }
                            break;
                        }
                        cur = to;
                    }
                }
            }
            Marshal => {
                self.gen_hex_rays(hg, sq, &HEX_ORTHO_DIRS, 3, true, true, us_occ, them_occ, out);
                self.gen_hex_rays(hg, sq, &HEX_DIAG_DIRS, 3, true, true, us_occ, them_occ, out);
                for &(dq, dr) in &HEX_KNIGHT_DIRS {
                    if let Some(to) = hg.step_qr(sq, dq, dr) {
                        if !us_occ.get(to) { out.push(Move::new(sq, to)); }
                    }
                }
            }
            Pawn | Jester => {}
        }
    }

    fn gen_hex_quiet_mimic(&self, hg: &HexGrid, sq: u8, kind: PieceKind, seen: &mut crate::bitboard::Bitboard) {
        let mut tmp = Vec::new();
        self.gen_hex_piece_moves(hg, sq, kind, self.all_occ, crate::bitboard::Bitboard::EMPTY, &mut tmp);
        for m in tmp {
            if !self.all_occ.get(m.to) {
                seen.set(m.to);
            }
        }
    }

    pub fn generate_legal_moves(&mut self) -> Vec<Move> {
        let mut pseudo = Vec::with_capacity(64);
        self.generate_pseudo_legal_moves(&mut pseudo);
        let us = self.side_to_move;
        let mut legal = Vec::with_capacity(pseudo.len());
        for mv in pseudo {
            let undo = self.make_move(mv);
            if !self.in_check(us) {
                legal.push(mv);
            }
            self.unmake_move(mv, undo);
        }
        legal
    }

    /// Generates only tactical moves (captures, promotions, rifle shots) for Quiescence Search.
    pub fn generate_tactical_moves(&mut self) -> Vec<Move> {
        let mut pseudo = Vec::with_capacity(64);
        self.generate_pseudo_legal_moves(&mut pseudo);
        let us = self.side_to_move;
        let them_occ = self.occ[us.opposite().idx()];
        let mut tactical = Vec::with_capacity(24);
        for mv in pseudo {
            let is_tac = mv.promo.is_some()
                || mv.flags == FLAG_EN_PASSANT
                || mv.flags == FLAG_RIFLE
                || them_occ.get(mv.to);
            if !is_tac {
                continue;
            }
            let undo = self.make_move(mv);
            if !self.in_check(us) {
                tactical.push(mv);
            }
            self.unmake_move(mv, undo);
        }
        tactical
    }

    fn gen_pawn_moves(&self, sq: u8, us: Color, out: &mut Vec<Move>) {
        let (f, r) = self.grid.coords(sq);
        let dir = us.forward_dir();
        let start_rank = if us == Color::White { 1 } else { self.grid.height - 2 };
        let promo_rank = if us == Color::White { self.grid.height - 1 } else { 0 };
        let them_occ = self.occ[us.opposite().idx()];

        // Forward pushes (up to pawn_init_step from start_rank)
        let max_steps = if r == start_rank { self.config.pawn_init_step } else { 1 };
        for step in 1..=max_steps {
            let nr = r as i16 + dir * (step as i16);
            let Some(to) = self.grid.sq_index(f as i16, nr) else { break };
            if self.all_occ.get(to) {
                break;
            }
            if nr as u8 == promo_rank {
                for &pk in &self.config.promotion_pool {
                    out.push(Move::promotion(sq, to, pk));
                }
            } else if step >= 2 {
                out.push(Move::with_flags(sq, to, FLAG_DOUBLE_PAWN));
            } else {
                out.push(Move::new(sq, to));
            }
        }

        // Diagonal captures & en passant
        let cap_r = r as i16 + dir;
        for df in [-1i16, 1i16] {
            if let Some(to) = self.grid.sq_index(f as i16 + df, cap_r) {
                if them_occ.get(to) {
                    if cap_r as u8 == promo_rank {
                        for &pk in &self.config.promotion_pool {
                            out.push(Move::promotion(sq, to, pk));
                        }
                    } else {
                        out.push(Move::new(sq, to));
                    }
                } else if self.ep_square == Some(to) {
                    out.push(Move::with_flags(sq, to, FLAG_EN_PASSANT));
                }
            }
        }
    }

    fn gen_atoms(
        &self,
        sq: u8,
        _us: Color,
        atoms: &[MoveAtom],
        us_occ: crate::bitboard::Bitboard,
        them_occ: crate::bitboard::Bitboard,
        quiet_only_override: bool,
        out: &mut Vec<Move>,
    ) {
        let (sf, sr) = self.grid.coords(sq);
        for &atom in atoms {
            match atom {
                MoveAtom::Leaper { dx, dy, mode } => {
                    for (df, dr) in expand_dirs(dx, dy) {
                        if let Some(to) = self.grid.sq_index(sf as i16 + df, sr as i16 + dr) {
                            if us_occ.get(to) { continue; }
                            let is_cap = them_occ.get(to);
                            if quiet_only_override && is_cap { continue; }
                            match mode {
                                MoveMode::QuietAndCapture => out.push(Move::new(sq, to)),
                                MoveMode::QuietOnly if !is_cap => out.push(Move::new(sq, to)),
                                MoveMode::CaptureOnly if is_cap => out.push(Move::new(sq, to)),
                                _ => {}
                            }
                        }
                    }
                }
                MoveAtom::Rider { dx, dy, max_dist, mode } => {
                    let limit = if max_dist == 0 { 16 } else { max_dist };
                    for (df, dr) in expand_dirs(dx, dy) {
                        let mut f = sf as i16 + df;
                        let mut r = sr as i16 + dr;
                        let mut step = 0u8;
                        while step < limit {
                            let Some(to) = self.grid.sq_index(f, r) else { break };
                            if us_occ.get(to) { break; }
                            let is_cap = them_occ.get(to);
                            if is_cap {
                                if !quiet_only_override && mode != MoveMode::QuietOnly {
                                    out.push(Move::new(sq, to));
                                }
                                break;
                            } else if mode != MoveMode::CaptureOnly {
                                out.push(Move::new(sq, to));
                            }
                            f += df;
                            r += dr;
                            step += 1;
                        }
                    }
                }
                MoveAtom::Hopper { dx, dy, max_dist, mode } => {
                    if quiet_only_override && mode == MoveMode::CaptureOnly { continue; }
                    let limit = if max_dist == 0 { 16 } else { max_dist };
                    for (df, dr) in expand_dirs(dx, dy) {
                        let mut f = sf as i16 + df;
                        let mut r = sr as i16 + dr;
                        let mut step = 0u8;
                        let mut jumped = false;
                        while step < limit {
                            let Some(to) = self.grid.sq_index(f, r) else { break };
                            if !jumped {
                                if self.all_occ.get(to) {
                                    jumped = true;
                                }
                            } else if self.all_occ.get(to) {
                                if them_occ.get(to) && !quiet_only_override && mode != MoveMode::QuietOnly {
                                    out.push(Move::new(sq, to));
                                }
                                break;
                            } else if mode != MoveMode::CaptureOnly {
                                out.push(Move::new(sq, to));
                            }
                            f += df;
                            r += dr;
                            step += 1;
                        }
                    }
                }
                MoveAtom::Rifle { dx, dy, max_dist } => {
                    if quiet_only_override { continue; }
                    let limit = if max_dist == 0 { 16 } else { max_dist };
                    for (df, dr) in expand_dirs(dx, dy) {
                        let mut f = sf as i16 + df;
                        let mut r = sr as i16 + dr;
                        let mut step = 0u8;
                        while step < limit {
                            let Some(to) = self.grid.sq_index(f, r) else { break };
                            if self.all_occ.get(to) {
                                if them_occ.get(to) {
                                    out.push(Move::with_flags(sq, to, FLAG_RIFLE));
                                }
                                break;
                            }
                            f += df;
                            r += dr;
                            step += 1;
                        }
                    }
                }
            }
        }
    }

    fn gen_quiet_mimic_targets(&self, sq: u8, atoms: &[MoveAtom], seen: &mut crate::bitboard::Bitboard) {
        let (sf, sr) = self.grid.coords(sq);
        for &atom in atoms {
            match atom {
                MoveAtom::Leaper { dx, dy, mode } if mode != MoveMode::CaptureOnly => {
                    for (df, dr) in expand_dirs(dx, dy) {
                        if let Some(to) = self.grid.sq_index(sf as i16 + df, sr as i16 + dr) {
                            if !self.all_occ.get(to) {
                                seen.set(to);
                            }
                        }
                    }
                }
                MoveAtom::Rider { dx, dy, max_dist, mode } if mode != MoveMode::CaptureOnly => {
                    let limit = if max_dist == 0 { 16 } else { max_dist };
                    for (df, dr) in expand_dirs(dx, dy) {
                        let mut f = sf as i16 + df;
                        let mut r = sr as i16 + dr;
                        let mut step = 0u8;
                        while step < limit {
                            let Some(to) = self.grid.sq_index(f, r) else { break };
                            if self.all_occ.get(to) { break; }
                            seen.set(to);
                            f += df;
                            r += dr;
                            step += 1;
                        }
                    }
                }
                _ => {}
            }
        }
    }

    fn gen_castling_moves(&self, us: Color, out: &mut Vec<Move>) {
        if !self.config.enable_castling || self.in_check(us) {
            return;
        }
        let them = us.opposite();
        let king_sq = self.king_sq[us.idx()];
        let (kf, rank) = self.grid.coords(king_sq);

        for (kingside, flag) in [(true, FLAG_CASTLE_KING), (false, FLAG_CASTLE_QUEEN)] {
            let Some((rook_sq, k_dest, r_dest)) = self.castle_targets(us, kingside) else { continue };
            // Verify rook is still present and friendly
            match self.mailbox[rook_sq as usize] {
                Some(p) if p.color == us && matches!(p.kind, PieceKind::Rook | PieceKind::Empress) => {}
                _ => continue,
            }

            let (rf, _) = self.grid.coords(rook_sq);
            let (kdf, _) = self.grid.coords(k_dest);
            let (rdf, _) = self.grid.coords(r_dest);

            // All squares between king/rook and their destinations must be empty (except king & rook themselves)
            let min_f = kf.min(rf).min(kdf).min(rdf);
            let max_f = kf.max(rf).max(kdf).max(rdf);
            let mut clear = true;
            for f in min_f..=max_f {
                let sq = rank * self.grid.width + f;
                if sq != king_sq && sq != rook_sq && self.all_occ.get(sq) {
                    clear = false;
                    break;
                }
            }
            if !clear {
                continue;
            }

            // King path (kf..=kdf) must not be attacked
            let k_min = kf.min(kdf);
            let k_max = kf.max(kdf);
            let mut safe = true;
            for f in k_min..=k_max {
                let sq = rank * self.grid.width + f;
                if self.is_square_attacked(sq, them) {
                    safe = false;
                    break;
                }
            }
            if safe {
                // Encode destination as king's destination square (standard UCI)
                out.push(Move::with_flags(king_sq, k_dest, flag));
            }
        }
    }

    pub fn status(&mut self) -> GameStatus {
        let legal = self.generate_legal_moves();
        if legal.is_empty() {
            if self.in_check(self.side_to_move) {
                return GameStatus::Checkmate(self.side_to_move.opposite());
            } else {
                return GameStatus::Stalemate;
            }
        }
        if self.halfmove_clock >= 100 {
            return GameStatus::DrawFiftyMove;
        }
        if self.is_threefold_repetition() {
            return GameStatus::DrawRepetition;
        }
        if self.is_insufficient_material() {
            return GameStatus::DrawInsufficientMaterial;
        }
        GameStatus::Ongoing
    }

    pub fn is_insufficient_material(&self) -> bool {
        let total = self.all_occ.count_ones();
        if total == 2 {
            return true; // K vs K
        }
        if total == 3 {
            // K+N vs K or K+B vs K
            let minors = self.piece_bb[0][PieceKind::Knight.idx()].count_ones()
                + self.piece_bb[1][PieceKind::Knight.idx()].count_ones()
                + self.piece_bb[0][PieceKind::Bishop.idx()].count_ones()
                + self.piece_bb[1][PieceKind::Bishop.idx()].count_ones();
            return minors == 1;
        }
        false
    }

    pub fn perft(&mut self, depth: u8) -> u64 {
        if depth == 0 {
            return 1;
        }
        let moves = self.generate_legal_moves();
        if depth == 1 {
            return moves.len() as u64;
        }
        let mut nodes = 0u64;
        for mv in moves {
            let undo = self.make_move(mv);
            nodes += self.perft(depth - 1);
            self.unmake_move(mv, undo);
        }
        nodes
    }
}
