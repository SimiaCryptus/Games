use crate::board::{Board, Move, FLAG_CASTLE_KING, FLAG_CASTLE_QUEEN, FLAG_RIFLE};
use crate::layout::VariantConfig;
use crate::piece::{Color, Piece, PieceKind};
use crate::topology::Topology;

pub fn sq_to_algebraic(board: &Board, sq: u8) -> String {
    let (f, r) = if let Some(hg) = &board.hex {
        hg.file_rank(sq)
    } else {
        board.grid.coords(sq)
    };
    let file_ch = (b'a' + f) as char;
    format!("{}{}", file_ch, r + 1)
}

pub fn algebraic_to_sq(board: &Board, s: &str) -> Option<u8> {
    let bytes = s.as_bytes();
    if bytes.len() < 2 {
        return None;
    }
    let f = bytes[0].checked_sub(b'a')?;
    let rank_num: u8 = s[1..].parse().ok()?;
    if rank_num == 0 {
        return None;
    }
    if let Some(hg) = &board.hex {
        hg.sq_from_file_rank(f, rank_num - 1)
    } else {
        board.grid.sq_index(f as i16, (rank_num - 1) as i16)
    }
}

pub fn move_to_uci(board: &Board, mv: Move) -> String {
    let mut s = format!("{}{}", sq_to_algebraic(board, mv.from), sq_to_algebraic(board, mv.to));
    if let Some(p) = mv.promo {
        s.push(p.code().to_ascii_lowercase());
    }
    s
}

pub fn move_from_uci(board: &mut Board, uci: &str) -> Option<Move> {
    let legal = board.generate_legal_moves();
    let trimmed = uci.trim().to_ascii_lowercase();
    for mv in legal {
        if move_to_uci(board, mv) == trimmed {
            return Some(mv);
        }
    }
    None
}

pub fn move_to_san(board: &mut Board, mv: Move) -> String {
    if mv.flags == FLAG_CASTLE_KING {
        return "O-O".to_string();
    }
    if mv.flags == FLAG_CASTLE_QUEEN {
        return "O-O-O".to_string();
    }
    let piece = board.mailbox[mv.from as usize].unwrap();
    let is_cap = board.mailbox[mv.to as usize].is_some()
        || mv.flags == crate::board::FLAG_EN_PASSANT
        || mv.flags == FLAG_RIFLE;
    let mut s = String::new();
    if piece.kind != PieceKind::Pawn {
        s.push(piece.kind.code());
    } else if is_cap {
        let (f, _) = board.grid.coords(mv.from);
        s.push((b'a' + f) as char);
    }
    if mv.flags == FLAG_RIFLE {
        s.push('^'); // Indicates ranged rifle shot
    } else if is_cap {
        s.push('x');
    }
    s.push_str(&sq_to_algebraic(board, mv.to));
    if let Some(promo) = mv.promo {
        s.push('=');
        s.push(promo.code());
    }
    let undo = board.make_move(mv);
    if board.in_check(board.side_to_move) {
        if board.generate_legal_moves().is_empty() {
            s.push('#');
        } else {
            s.push('+');
        }
    }
    board.unmake_move(mv, undo);
    s
}

/// Serializes board to FEN (100% standard FEN on 8x8 classic; FEN-X with [WxH] or [HEX:R] prefix).
pub fn to_fen_x(board: &Board) -> String {
    if let Some(hg) = &board.hex {
        let mut out = format!("[HEX:{}] ", hg.radius);
        let mut entries = Vec::new();
        for sq in 0..hg.num_squares() {
            if let Some(p) = board.mailbox[sq] {
                let ch = if p.color == Color::White {
                    p.kind.code()
                } else {
                    p.kind.code().to_ascii_lowercase()
                };
                entries.push(format!("{}{}", ch, sq_to_algebraic(board, sq as u8)));
            }
        }
        out.push_str(&entries.join(","));
        out.push(' ');
        out.push(if board.side_to_move == Color::White { 'w' } else { 'b' });
        out.push_str(&format!(" - - {} {}", board.halfmove_clock, board.fullmove_number));
        return out;
    }
    let mut out = String::new();
    if board.grid.width != 8 || board.grid.height != 8 {
        out.push_str(&format!("[{}x{}] ", board.grid.width, board.grid.height));
    }
    for r in (0..board.grid.height).rev() {
        let mut empty = 0u8;
        for f in 0..board.grid.width {
            let sq = r * board.grid.width + f;
            if let Some(p) = board.mailbox[sq as usize] {
                if empty > 0 {
                    out.push_str(&empty.to_string());
                    empty = 0;
                }
                let ch = p.kind.code();
                out.push(if p.color == Color::White { ch } else { ch.to_ascii_lowercase() });
            } else {
                empty += 1;
            }
        }
        if empty > 0 {
            out.push_str(&empty.to_string());
        }
        if r > 0 {
            out.push('/');
        }
    }
    out.push(' ');
    out.push(if board.side_to_move == Color::White { 'w' } else { 'b' });
    out.push(' ');

    let mut castle_str = String::new();
    if board.castling.kingside_rook[0].is_some() { castle_str.push('K'); }
    if board.castling.queenside_rook[0].is_some() { castle_str.push('Q'); }
    if board.castling.kingside_rook[1].is_some() { castle_str.push('k'); }
    if board.castling.queenside_rook[1].is_some() { castle_str.push('q'); }
    if castle_str.is_empty() { castle_str.push('-'); }
    out.push_str(&castle_str);

    out.push(' ');
    if let Some(ep) = board.ep_square {
        out.push_str(&sq_to_algebraic(board, ep));
    } else {
        out.push('-');
    }

    out.push_str(&format!(" {} {}", board.halfmove_clock, board.fullmove_number));
    out
}

/// Parses standard FEN or FEN-X (`[WxH] <ranks> <stm> <castling> <ep> <half> <full>`).
pub fn from_fen_x(fen: &str) -> Result<Board, String> {
    let mut s = fen.trim();
    let mut width = 8u8;
    let mut height = 8u8;

    if s.starts_with('[') {
        let end = s.find(']').ok_or("Unclosed FEN-X header")?;
        let header = &s[1..end];
        let mut parts = header.split('x');
        width = parts.next().ok_or("Missing width")?.parse().map_err(|_| "Bad width")?;
        height = parts.next().ok_or("Missing height")?.parse().map_err(|_| "Bad height")?;
        s = s[end + 1..].trim();
    }

    let fields: Vec<&str> = s.split_whitespace().collect();
    if fields.len() < 4 {
        return Err("FEN requires at least 4 fields".into());
    }

    let ranks: Vec<&str> = fields[0].split('/').collect();
    if ranks.len() != height as usize {
        height = ranks.len() as u8;
    }

    let pawn_step = if height >= 10 { 3 } else if height >= 7 { 2 } else { 1 };
    let cfg = VariantConfig::new(
        "fen",
        width,
        height,
        vec![],
        pawn_step,
        width >= 6,
        vec![PieceKind::Queen, PieceKind::Rook, PieceKind::Bishop, PieceKind::Knight],
        0,
    );
    let mut board = Board::from_config(cfg);
    // Clear initial placement
    for sq in 0..board.grid.num_squares() {
        board.remove_piece(sq as u8);
    }
    board.castling = Default::default();
    board.history_hashes.clear();

    for (ri, rank_str) in ranks.iter().enumerate() {
        let r = height - 1 - ri as u8;
        let mut f = 0u8;
        let mut chars = rank_str.chars().peekable();
        while let Some(ch) = chars.next() {
            if ch.is_ascii_digit() {
                let mut num = (ch as u8) - b'0';
                while let Some(&next_ch) = chars.peek() {
                    if next_ch.is_ascii_digit() {
                        num = num * 10 + ((next_ch as u8) - b'0');
                        chars.next();
                    } else {
                        break;
                    }
                }
                f += num;
            } else {
                let color = if ch.is_ascii_uppercase() { Color::White } else { Color::Black };
                let kind = PieceKind::from_code(ch)
                    .ok_or_else(|| format!("Unknown piece char '{}'", ch))?;
                if f >= width {
                    return Err(format!("Rank {} overflows width {}", r + 1, width));
                }
                board.put_piece(r * width + f, Piece { color, kind });
                f += 1;
            }
        }
    }

    board.side_to_move = match fields[1] {
        "w" => Color::White,
        "b" => Color::Black,
        _ => return Err("Invalid side to move".into()),
    };

    let c_str = fields[2];
    if c_str != "-" {
        let w = board.grid.width;
        let h = board.grid.height;
        if c_str.contains('K') {
            let kf = board.grid.coords(board.king_sq[0]).0;
            board.castling.kingside_rook[0] = ((kf + 1)..w)
                .rev()
                .find(|&f| matches!(board.mailbox[f as usize], Some(p) if p.color == Color::White && matches!(p.kind, PieceKind::Rook | PieceKind::Empress)));
        }
        if c_str.contains('Q') {
            let kf = board.grid.coords(board.king_sq[0]).0;
            board.castling.queenside_rook[0] = (0..kf)
                .find(|&f| matches!(board.mailbox[f as usize], Some(p) if p.color == Color::White && matches!(p.kind, PieceKind::Rook | PieceKind::Empress)));
        }
        if c_str.contains('k') {
            let kf = board.grid.coords(board.king_sq[1]).0;
            board.castling.kingside_rook[1] = ((kf + 1)..w)
                .rev()
                .find(|&f| matches!(board.mailbox[((h - 1) * w + f) as usize], Some(p) if p.color == Color::Black && matches!(p.kind, PieceKind::Rook | PieceKind::Empress)));
        }
        if c_str.contains('q') {
            let kf = board.grid.coords(board.king_sq[1]).0;
            board.castling.queenside_rook[1] = (0..kf)
                .find(|&f| matches!(board.mailbox[((h - 1) * w + f) as usize], Some(p) if p.color == Color::Black && matches!(p.kind, PieceKind::Rook | PieceKind::Empress)));
        }
    }

    if fields[3] != "-" {
        if let Some(ep_sq) = algebraic_to_sq(&board, fields[3]) {
            board.ep_square = Some(ep_sq);
            let (ef, er) = board.grid.coords(ep_sq);
            let pawn_r = if board.side_to_move == Color::White {
                er.saturating_sub(1)
            } else {
                er + 1
            };
            board.ep_pawn_sq = board.grid.sq_index(ef as i16, pawn_r as i16);
        }
    }

    board.halfmove_clock = fields.get(4).and_then(|v| v.parse().ok()).unwrap_or(0);
    board.fullmove_number = fields.get(5).and_then(|v| v.parse().ok()).unwrap_or(1);
    board.recompute_hash();
    board.history_hashes.push(board.hash);
    Ok(board)
}
