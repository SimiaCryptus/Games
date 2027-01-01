use chromatic_ai::{evaluate, PersonalityGenome, SearchLimits, Searcher};
use chromatic_core::{
    move_from_uci, move_to_san, move_to_uci, to_fen_x, Board, Color, GameStatus, Move,
    VariantConfig, VariantPreset,
};
use chromatic_lab::{analyze_variant, evolve_genomes, EvolutionConfig, EvolutionStyle};
use std::io::{self, Write};
use std::time::Instant;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() || args[0] == "--help" || args[0] == "-h" {
        print_help();
        return;
    }

    match args[0].as_str() {
        "play" => cmd_play(&args[1..]),
        "watch" => cmd_watch(&args[1..]),
        "analyze" => cmd_analyze(&args[1..]),
        "evolve" => cmd_evolve(&args[1..]),
        "perft" => cmd_perft(&args[1..]),
        other => {
            eprintln!("Unknown command '{}'. Use --help.", other);
            std::process::exit(1);
        }
    }
}

fn print_help() {
    println!(
        "\x1b[1;38;2;140;220;255mChromatic Chess CLI & Variant Research Lab\x1b[0m\n\
        \nUSAGE:\n  \
          chromatic-cli play    [--variant classic] [--personality grandmaster] [--nodes 30000] [--depth 5]\n  \
          chromatic-cli watch   [--variant exotic-citadel] [--white berserker] [--black fortress] [--nodes 20000]\n  \
          chromatic-cli analyze [--variants classic,mini-blitz,capablanca,exotic-citadel] [--games 20] [--nodes 15000] [--threads 4] [--out report.json]\n  \
          chromatic-cli evolve  [--variant capablanca] [--population 16] [--generations 8] [--style aggressive] [--nodes 10000] [--out genome.json]\n  \
          chromatic-cli perft   [--variant classic] [--depth 4]\n"
    );
}

fn get_opt(args: &[String], key: &str, default: &str) -> String {
    for i in 0..args.len() {
        if args[i] == key && i + 1 < args.len() {
            return args[i + 1].clone();
        }
    }
    default.to_string()
}

fn render_ansi_board(board: &Board, last_mv: Option<Move>, eval_cp: i32) {
    let w = board.grid.width;
    let h = board.grid.height;
    println!(
        "\n\x1b[1;38;2;180;235;255m=== Chromatic Chess [{}: {}x{}] | Turn: {} | Eval: {:+.2} ===\x1b[0m",
        board.config.id,
        w,
        h,
        if board.side_to_move == Color::White { "White" } else { "Black" },
        (eval_cp as f64) / 100.0
    );
    for r in (0..h).rev() {
        print!("\x1b[38;2;140;155;180m{:2} \x1b[0m", r + 1);
        for f in 0..w {
            let sq = r * w + f;
            let is_light = (f + r) % 2 == 1;
            let is_last = last_mv.map(|m| m.from == sq || m.to == sq).unwrap_or(false);
            let bg = if is_last {
                "\x1b[48;2;120;95;190m"
            } else if is_light {
                "\x1b[48;2;52;62;92m"
            } else {
                "\x1b[48;2;28;34;54m"
            };
            if let Some(p) = board.mailbox[sq as usize] {
                let fg = if p.color == Color::White {
                    "\x1b[1;38;2;245;250;255m"
                } else {
                    "\x1b[1;38;2;255;170;115m"
                };
                print!("{}{} {} \x1b[0m", bg, fg, p.kind.unicode_glyph(p.color));
            } else {
                print!("{}   \x1b[0m", bg);
            }
        }
        println!();
    }
    print!("   ");
    for f in 0..w {
        print!("\x1b[38;2;140;155;180m {} \x1b[0m", (b'a' + f) as char);
    }
    println!("\nFEN: {}", to_fen_x(board));
}

fn cmd_play(args: &[String]) {
    let var_name = get_opt(args, "--variant", "classic");
    let pers_name = get_opt(args, "--personality", "grandmaster");
    let nodes: u64 = get_opt(args, "--nodes", "30000").parse().unwrap_or(30000);
    let depth: u8 = get_opt(args, "--depth", "5").parse().unwrap_or(5);

    let preset = VariantPreset::from_str_id(&var_name).unwrap_or(VariantPreset::Classic);
    let mut board = Board::from_config(VariantConfig::from_preset(preset, 42));
    let genome = PersonalityGenome::from_preset_name(&pers_name);
    let mut searcher = Searcher::new(16);
    let limits = SearchLimits { max_depth: depth, max_nodes: nodes, ..Default::default() };

    let mut last_mv = None;
    let stdin = io::stdin();

    loop {
        let eval_cp = evaluate(&board, &genome);
        let white_cp = if board.side_to_move == Color::White { eval_cp } else { -eval_cp };
        render_ansi_board(&board, last_mv, white_cp);

        match board.status() {
            GameStatus::Ongoing => {}
            st => {
                println!("Game Over: {:?}", st);
                break;
            }
        }

        if board.side_to_move == Color::White {
            print!("Your move (UCI e.g. e2e4, 'moves', or 'quit'): ");
            io::stdout().flush().ok();
            let mut line = String::new();
            if stdin.read_line(&mut line).is_err() {
                break;
            }
            let cmd = line.trim();
            if cmd == "quit" || cmd == "q" {
                break;
            }
            if cmd == "moves" {
                let legal = board.generate_legal_moves();
                let list: Vec<String> = legal.iter().map(|&m| move_to_uci(&board, m)).collect();
                println!("Legal ({}): {}", list.len(), list.join(", "));
                continue;
            }
            if let Some(mv) = move_from_uci(&mut board, cmd) {
                let san = move_to_san(&mut board, mv);
                board.make_move(mv);
                last_mv = Some(mv);
                println!("Played: {}", san);
            } else {
                println!("Illegal move '{}'. Type 'moves' to list legal moves.", cmd);
            }
        } else {
            let t0 = Instant::now();
            let res = searcher.search(&mut board, &genome, &limits);
            if let Some(mv) = res.best_move {
                let san = move_to_san(&mut board, mv);
                let uci = move_to_uci(&board, mv);
                board.make_move(mv);
                last_mv = Some(mv);
                println!(
                    "AI ({}) plays {} ({}) | depth {} | {} nodes in {}ms",
                    genome.name,
                    san,
                    uci,
                    res.depth,
                    res.nodes,
                    t0.elapsed().as_millis()
                );
            } else {
                break;
            }
        }
    }
}

fn cmd_watch(args: &[String]) {
    let var_name = get_opt(args, "--variant", "exotic-citadel");
    let w_name = get_opt(args, "--white", "berserker");
    let b_name = get_opt(args, "--black", "fortress");
    let nodes: u64 = get_opt(args, "--nodes", "15000").parse().unwrap_or(15000);
    let max_plies: usize = get_opt(args, "--max-plies", "60").parse().unwrap_or(60);

    let preset = VariantPreset::from_str_id(&var_name).unwrap_or(VariantPreset::ExoticCitadel);
    let mut board = Board::from_config(VariantConfig::from_preset(preset, 7));
    let wg = PersonalityGenome::from_preset_name(&w_name);
    let bg = PersonalityGenome::from_preset_name(&b_name);
    let mut ws = Searcher::new(8);
    let mut bs = Searcher::new(8);
    let limits = SearchLimits { max_depth: 5, max_nodes: nodes, ..Default::default() };

    for ply in 0..max_plies {
        if board.status() != GameStatus::Ongoing {
            break;
        }
        let is_w = board.side_to_move == Color::White;
        let res = if is_w {
            ws.search(&mut board, &wg, &limits)
        } else {
            bs.search(&mut board, &bg, &limits)
        };
        let Some(mv) = res.best_move else { break };
        let san = move_to_san(&mut board, mv);
        board.make_move(mv);
        let last_mv = Some(mv);
        let white_cp = if is_w { res.score_cp } else { -res.score_cp };
        if ply % 4 == 0 || ply + 1 == max_plies {
            render_ansi_board(&board, last_mv, white_cp);
        }
        println!("Ply {:3}: {} ({}) | eval {:+.2}", ply + 1, san, if is_w { &wg.name } else { &bg.name }, white_cp as f64 / 100.0);
    }
    println!("Final status: {:?}", board.status());
}

fn cmd_analyze(args: &[String]) {
    let vars = get_opt(args, "--variants", "classic,mini-blitz,capablanca,exotic-citadel");
    let games: usize = get_opt(args, "--games", "12").parse().unwrap_or(12);
    let nodes: u64 = get_opt(args, "--nodes", "8000").parse().unwrap_or(8000);
    let threads: usize = get_opt(args, "--threads", "4").parse().unwrap_or(4);
    let out_path = get_opt(args, "--out", "");

    println!("| Variant | Size | Balance | Decisive | Drama | Skill | Med.Plies | Branch | Entropy | Playability |");
    println!("| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |");

    let mut json_items = Vec::new();
    for v in vars.split(',').map(|s| s.trim()).filter(|s| !s.is_empty()) {
        let preset = VariantPreset::from_str_id(v).unwrap_or(VariantPreset::Classic);
        let cfg = VariantConfig::from_preset(preset, 42);
        let rep = analyze_variant(&cfg, games, nodes, threads);
        println!(
            "| {} | {}x{} | {:.3} | {:.1}% | {:.2} | {:.2} | {} | {:.1} | {:.3} | {:.1} |",
            rep.variant_id,
            rep.width,
            rep.height,
            rep.first_mover_balance,
            rep.decisiveness * 100.0,
            rep.drama_index,
            rep.skill_gradient,
            rep.median_plies,
            rep.mean_branching,
            rep.piece_dominance_entropy,
            rep.playability_score
        );
        json_items.push(rep.to_json());
    }

    if !out_path.is_empty() {
        let payload = format!("[{}]\n", json_items.join(",\n"));
        if let Some(parent) = std::path::Path::new(&out_path).parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        std::fs::write(&out_path, payload).expect("write report json");
        println!("Saved report to {}", out_path);
    }
}

fn cmd_evolve(args: &[String]) {
    let var_name = get_opt(args, "--variant", "mini-blitz");
    let pop: usize = get_opt(args, "--population", "10").parse().unwrap_or(10);
    let gens: usize = get_opt(args, "--generations", "4").parse().unwrap_or(4);
    let style = EvolutionStyle::from_str_id(&get_opt(args, "--style", "aggressive"));
    let nodes: u64 = get_opt(args, "--nodes", "4000").parse().unwrap_or(4000);
    let threads: usize = get_opt(args, "--threads", "4").parse().unwrap_or(4);
    let out_path = get_opt(args, "--out", "");

    let preset = VariantPreset::from_str_id(&var_name).unwrap_or(VariantPreset::MiniBlitz);
    let cfg = VariantConfig::from_preset(preset, 42);
    let res = evolve_genomes(
        &cfg,
        &EvolutionConfig {
            population_size: pop,
            generations: gens,
            matches_per_genome: 2,
            nodes_per_move: nodes,
            style,
            threads,
            seed: 2027,
        },
    );

    for h in &res.history {
        println!(
            "Gen {:2}: best={:.2} ({}) | mean={:.2}",
            h.generation, h.best_fitness, h.best_name, h.mean_fitness
        );
    }
    let json = res.champion.to_json();
    println!("Champion Genome:\n{}", json);
    if !out_path.is_empty() {
        if let Some(parent) = std::path::Path::new(&out_path).parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        std::fs::write(&out_path, format!("{}\n", json)).expect("write genome json");
        println!("Saved champion genome to {}", out_path);
    }
}

fn cmd_perft(args: &[String]) {
    let var_name = get_opt(args, "--variant", "classic");
    let depth: u8 = get_opt(args, "--depth", "4").parse().unwrap_or(4);
    let preset = VariantPreset::from_str_id(&var_name).unwrap_or(VariantPreset::Classic);
    let mut board = Board::from_config(VariantConfig::from_preset(preset, 0));
    let t0 = Instant::now();
    let nodes = board.perft(depth);
    let ms = t0.elapsed().as_millis().max(1);
    println!(
        "perft({}, depth={}) = {} nodes in {}ms ({} knps)",
        board.config.id,
        depth,
        nodes,
        ms,
        nodes / (ms as u64)
    );
}
