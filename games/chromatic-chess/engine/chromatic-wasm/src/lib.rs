use chromatic_ai::{evaluate, PersonalityGenome, SearchLimits, Searcher};
use chromatic_core::{
    from_fen_x, move_from_uci, move_to_san, move_to_uci, to_fen_x, Board, Color, GameStatus,
    Move, Topology, UndoInfo, VariantConfig, VariantPreset, FLAG_CASTLE_KING, FLAG_CASTLE_QUEEN,
    FLAG_EN_PASSANT, FLAG_RIFLE,
};
use std::cell::RefCell;

struct EngineState {
    board: Board,
    searcher: Searcher,
    genome: PersonalityGenome,
    undo_stack: Vec<(Move, UndoInfo, String)>,
    last_result: Vec<u8>,
}

thread_local! {
    static ENGINE: RefCell<EngineState> = RefCell::new(EngineState {
        board: Board::from_config(VariantConfig::from_preset(VariantPreset::Classic, 0)),
        searcher: Searcher::new(8),
        genome: PersonalityGenome::grandmaster(),
        undo_stack: Vec::new(),
        last_result: Vec::new(),
    });
}

fn read_str(ptr: *const u8, len: usize) -> String {
    if ptr.is_null() || len == 0 {
        return String::new();
    }
    let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
    String::from_utf8_lossy(slice).into_owned()
}

fn set_result(state: &mut EngineState, s: String) -> usize {
    state.last_result = s.into_bytes();
    state.last_result.len()
}

#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buf = Vec::with_capacity(len);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

#[no_mangle]
pub extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if !ptr.is_null() && len > 0 {
        unsafe {
            let _ = Vec::from_raw_parts(ptr, 0, len);
        }
    }
}

#[no_mangle]
pub extern "C" fn result_ptr() -> *const u8 {
    ENGINE.with(|e| e.borrow().last_result.as_ptr())
}

#[no_mangle]
pub extern "C" fn result_len() -> usize {
    ENGINE.with(|e| e.borrow().last_result.len())
}

#[no_mangle]
pub extern "C" fn init_variant(
    preset_ptr: *const u8,
    preset_len: usize,
    width: u32,
    height: u32,
    seed: u32,
    custom_ptr: *const u8,
    custom_len: usize,
) -> usize {
    let preset_str = read_str(preset_ptr, preset_len);
    let custom_str = read_str(custom_ptr, custom_len);

    let cfg = if !custom_str.trim().is_empty() {
        VariantConfig::from_custom_layout(width as u8, height as u8, &custom_str)
    } else if preset_str == "chromatic-random" {
        VariantConfig::chromatic_random(width as u8, height as u8, seed as u64)
    } else {
        let preset = VariantPreset::from_str_id(&preset_str).unwrap_or(VariantPreset::Classic);
        let mut c = VariantConfig::from_preset(preset, seed as u64);
        if !c.is_hex && width >= 5 && height >= 5 && (width as u8 != c.width || height as u8 != c.height) {
            c = VariantConfig::new(
                &c.id,
                width as u8,
                height as u8,
                c.back_rank,
                if height >= 10 { 3 } else if height >= 7 { 2 } else { 1 },
                width >= 6,
                c.promotion_pool,
                seed as u64,
            );
        }
        c
    };

    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        st.board = Board::from_config(cfg);
        st.searcher.tt.clear();
        st.undo_stack.clear();
        let json = build_state_json(&mut st);
        set_result(&mut st, json)
    })
}

#[no_mangle]
pub extern "C" fn load_fen(ptr: *const u8, len: usize) -> usize {
    let fen = read_str(ptr, len);
    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        match from_fen_x(&fen) {
            Ok(b) => {
                st.board = b;
                st.searcher.tt.clear();
                st.undo_stack.clear();
                let json = build_state_json(&mut st);
                set_result(&mut st, json)
            }
            Err(err) => set_result(&mut st, format!("{{\"error\":\"{}\"}}", err.replace('"', "\\\""))),
        }
    })
}

#[no_mangle]
pub extern "C" fn get_state() -> usize {
    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        let json = build_state_json(&mut st);
        set_result(&mut st, json)
    })
}

#[no_mangle]
pub extern "C" fn make_uci_move(ptr: *const u8, len: usize) -> usize {
    let uci = read_str(ptr, len);
    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        if let Some(mv) = move_from_uci(&mut st.board, &uci) {
            let san = move_to_san(&mut st.board, mv);
            let undo = st.board.make_move(mv);
            st.undo_stack.push((mv, undo, san));
            let json = build_state_json(&mut st);
            set_result(&mut st, json)
        } else {
            set_result(&mut st, "{\"error\":\"Illegal move\"}".to_string())
        }
    })
}

#[no_mangle]
pub extern "C" fn undo_move() -> usize {
    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        if let Some((mv, undo, _)) = st.undo_stack.pop() {
            st.board.unmake_move(mv, undo);
        }
        let json = build_state_json(&mut st);
        set_result(&mut st, json)
    })
}

#[no_mangle]
pub extern "C" fn set_genome_json(ptr: *const u8, len: usize) -> usize {
    let s = read_str(ptr, len);
    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        st.genome = if s.trim().starts_with('{') {
            PersonalityGenome::from_json(&s)
        } else {
            PersonalityGenome::from_preset_name(&s)
        };
        let out = st.genome.to_json();
        set_result(&mut st, out)
    })
}

#[no_mangle]
pub extern "C" fn search_best_move(
    max_depth: u32,
    max_nodes: u32,
    jitter_cp: i32,
    blunder_pct: u32,
    seed: u32,
) -> usize {
    ENGINE.with(|e| {
        let mut st = e.borrow_mut();
        let limits = SearchLimits {
            max_depth: (max_depth as u8).clamp(1, 14),
            max_nodes: (max_nodes as u64).max(200),
            jitter_cp: jitter_cp.max(0),
            blunder_chance: (blunder_pct as f32) / 100.0,
            seed: seed as u64,
        };
        let genome = st.genome.clone();
        let EngineState { board, searcher, .. } = &mut *st;
        let res = searcher.search(board, &genome, &limits);
        let uci = res
            .best_move
            .map(|m| move_to_uci(board, m))
            .unwrap_or_default();
        let san = res
            .best_move
            .map(|m| move_to_san(board, m))
            .unwrap_or_default();
        let white_cp = if board.side_to_move == Color::White {
            res.score_cp
        } else {
            -res.score_cp
        };
        let out = format!(
            "{{\"uci\":\"{}\",\"san\":\"{}\",\"scoreCp\":{},\"depth\":{},\"nodes\":{}}}",
            uci, san, white_cp, res.depth, res.nodes
        );
        set_result(&mut st, out)
    })
}

fn build_state_json(st: &mut EngineState) -> String {
    let b = &mut st.board;
    let w = b.grid.width;
    let h = b.grid.height;
    let fen = to_fen_x(b);
    let legal = b.generate_legal_moves();
    let in_check = b.in_check(b.side_to_move);
    let status = b.status();
    let static_eval = evaluate(b, &st.genome);
    let white_eval = if b.side_to_move == Color::White { static_eval } else { -static_eval };

    let status_str = match status {
        GameStatus::Ongoing => "ongoing",
        GameStatus::Checkmate(Color::White) => "checkmate_white",
        GameStatus::Checkmate(Color::Black) => "checkmate_black",
        GameStatus::Stalemate => "stalemate",
        GameStatus::DrawFiftyMove => "draw_fifty",
        GameStatus::DrawRepetition => "draw_repetition",
        GameStatus::DrawInsufficientMaterial => "draw_insufficient",
    };

    // Pieces array
    let mut pieces_json = String::from("[");
    let mut first = true;
    for sq in 0..b.num_squares() {
        if let Some(p) = b.mailbox[sq] {
            if !first { pieces_json.push(','); }
            first = false;
            if let Some(hg) = &b.hex {
                let (q, r) = hg.qr(sq as u8);
                let (f, rk) = hg.file_rank(sq as u8);
                pieces_json.push_str(&format!(
                    "{{\"sq\":{},\"f\":{},\"r\":{},\"q\":{},\"hr\":{},\"c\":\"{}\",\"k\":\"{}\"}}",
                    sq,
                    f,
                    rk,
                    q,
                    r,
                    if p.color == Color::White { "w" } else { "b" },
                    p.kind.code()
                ));
            } else {
                let (f, r) = b.grid.coords(sq as u8);
                pieces_json.push_str(&format!(
                    "{{\"sq\":{},\"f\":{},\"r\":{},\"c\":\"{}\",\"k\":\"{}\"}}",
                    sq,
                    f,
                    r,
                    if p.color == Color::White { "w" } else { "b" },
                    p.kind.code()
                ));
            }
        }
    }
    pieces_json.push(']');

    // Hex cells metadata (only populated on hex boards)
    let (topology_str, hex_radius, hex_cells_json) = if let Some(hg) = &b.hex {
        let mut cj = String::from("[");
        for sq in 0..hg.num_squares() {
            if sq > 0 { cj.push(','); }
            let (q, r) = hg.qr(sq as u8);
            let col_idx = chromatic_core::HexGrid::color_index(q, r);
            cj.push_str(&format!("{{\"sq\":{},\"q\":{},\"r\":{},\"ci\":{}}}", sq, q, r, col_idx));
        }
        cj.push(']');
        ("hex", hg.radius, cj)
    } else {
        ("rect", 0u8, "[]".to_string())
    };

    // Legal moves array
    let mut moves_json = String::from("[");
    for (i, mv) in legal.iter().enumerate() {
        if i > 0 { moves_json.push(','); }
        let uci = move_to_uci(b, *mv);
        let is_cap = b.mailbox[mv.to as usize].is_some()
            || mv.flags == FLAG_EN_PASSANT
            || mv.flags == FLAG_RIFLE;
        let kind = if mv.flags == FLAG_RIFLE {
            "rifle"
        } else if mv.flags == FLAG_CASTLE_KING || mv.flags == FLAG_CASTLE_QUEEN {
            "castle"
        } else if mv.flags == FLAG_EN_PASSANT {
            "ep"
        } else if mv.promo.is_some() {
            "promo"
        } else if is_cap {
            "capture"
        } else {
            "quiet"
        };
        let promo = mv.promo.map(|p| p.code().to_string()).unwrap_or_default();
        moves_json.push_str(&format!(
            "{{\"from\":{},\"to\":{},\"uci\":\"{}\",\"kind\":\"{}\",\"promo\":\"{}\"}}",
            mv.from, mv.to, uci, kind, promo
        ));
    }
    moves_json.push(']');

    // Move history SAN
    let mut hist_json = String::from("[");
    for (i, (_, _, san)) in st.undo_stack.iter().enumerate() {
        if i > 0 { hist_json.push(','); }
        hist_json.push('"');
        hist_json.push_str(san);
        hist_json.push('"');
    }
    hist_json.push(']');

    let last_move = st
        .undo_stack
        .last()
        .map(|(m, _, _)| format!("{{\"from\":{},\"to\":{},\"rifle\":{}}}", m.from, m.to, m.flags == FLAG_RIFLE))
        .unwrap_or_else(|| "null".to_string());

    format!(
        "{{\"variant\":\"{}\",\"topology\":\"{}\",\"hexRadius\":{},\"hexCells\":{},\"width\":{},\"height\":{},\"turn\":\"{}\",\"inCheck\":{},\"status\":\"{}\",\"evalCp\":{},\"fen\":\"{}\",\"pieces\":{},\"legalMoves\":{},\"history\":{},\"lastMove\":{},\"genome\":{}}}",
        b.config.id,
        topology_str,
        hex_radius,
        hex_cells_json,
        w,
        h,
        if b.side_to_move == Color::White { "w" } else { "b" },
        in_check,
        status_str,
        white_eval,
        fen,
        pieces_json,
        moves_json,
        hist_json,
        last_move,
        st.genome.to_json()
    )
}
