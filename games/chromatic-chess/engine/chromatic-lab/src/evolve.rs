use crate::arena::play_game;
use chromatic_ai::{PersonalityGenome, SearchLimits};
use chromatic_core::{Color, SplitMix64, VariantConfig};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EvolutionStyle {
    Balanced,
    Aggressive,
    Fortress,
    Chaotic,
}

impl EvolutionStyle {
    pub fn from_str_id(s: &str) -> Self {
        match s.trim().to_ascii_lowercase().as_str() {
            "aggressive" | "berserker" => Self::Aggressive,
            "fortress" | "defensive" => Self::Fortress,
            "chaotic" | "trickster" => Self::Chaotic,
            _ => Self::Balanced,
        }
    }
}

#[derive(Clone, Debug)]
pub struct EvolutionConfig {
    pub population_size: usize,
    pub generations: usize,
    pub matches_per_genome: usize,
    pub nodes_per_move: u64,
    pub style: EvolutionStyle,
    pub threads: usize,
    pub seed: u64,
}

#[derive(Clone, Debug)]
pub struct GenerationSummary {
    pub generation: usize,
    pub best_fitness: f64,
    pub mean_fitness: f64,
    pub best_name: String,
}

#[derive(Clone, Debug)]
pub struct EvolutionResult {
    pub champion: PersonalityGenome,
    pub history: Vec<GenerationSummary>,
}

/// Multi-objective Genetic Algorithm for evolving AI Personality Genomes.
pub fn evolve_genomes(variant: &VariantConfig, cfg: &EvolutionConfig) -> EvolutionResult {
    let pop_size = cfg.population_size.max(6);
    let mut rng = SplitMix64::new(cfg.seed);

    // Initialize population seeded from the 5 archetypes + mutated variants
    let seeds = [
        PersonalityGenome::grandmaster(),
        PersonalityGenome::berserker(),
        PersonalityGenome::iron_fortress(),
        PersonalityGenome::chromatic_sniper(),
        PersonalityGenome::chaos_trickster(),
    ];
    let mut population: Vec<PersonalityGenome> = Vec::with_capacity(pop_size);
    for i in 0..pop_size {
        if i < seeds.len() {
            population.push(seeds[i].clone());
        } else {
            let p1 = &seeds[i % seeds.len()];
            let p2 = &seeds[(i + 1) % seeds.len()];
            population.push(PersonalityGenome::crossover_and_mutate(
                p1,
                p2,
                0.3,
                0.45,
                0.15,
                &mut rng,
                format!("Gen0-{}", i),
            ));
        }
    }

    let mut history = Vec::with_capacity(cfg.generations);
    let lim = SearchLimits {
        max_depth: 4,
        max_nodes: cfg.nodes_per_move.max(1_000),
        jitter_cp: 4,
        blunder_chance: 0.0,
        seed: cfg.seed,
    };

    for gen in 0..cfg.generations.max(1) {
        // Pair each genome with random opponents (color-swapped pairs) in parallel
        let pairs_per = cfg.matches_per_genome.max(2);
        let mut matchups: Vec<(usize, usize, u64)> = Vec::with_capacity(pop_size * pairs_per);
        for i in 0..pop_size {
            for m in 0..pairs_per {
                let mut opp = (rng.next_u64() as usize) % pop_size;
                if opp == i {
                    opp = (i + 1) % pop_size;
                }
                let game_seed = rng.next_u64();
                if m % 2 == 0 {
                    matchups.push((i, opp, game_seed));
                } else {
                    matchups.push((opp, i, game_seed));
                }
            }
        }

        let threads = cfg.threads.max(1).min(matchups.len().max(1));
        let results: Vec<(usize, usize, f64, f64, u16, u32)> = std::thread::scope(|s| {
            let mut handles = Vec::new();
            let chunk = (matchups.len() + threads - 1) / threads;
            for t in 0..threads {
                let start = t * chunk;
                let end = (start + chunk).min(matchups.len());
                if start >= end {
                    continue;
                }
                let slice = matchups[start..end].to_vec();
                let pop_ref = &population;
                let lim_ref = &lim;
                handles.push(s.spawn(move || {
                    let mut out = Vec::with_capacity(slice.len());
                    for (wi, bi, gseed) in slice {
                        let res = play_game(variant, &pop_ref[wi], &pop_ref[bi], lim_ref, lim_ref, 120, 2, gseed);
                        let (w_pts, b_pts) = match res.winner {
                            Some(Color::White) => (1.0, 0.0),
                            Some(Color::Black) => (0.0, 1.0),
                            None => (0.5, 0.5),
                        };
                        out.push((wi, bi, w_pts, b_pts, res.plies, res.checks_given));
                    }
                    out
                }));
            }
            let mut all = Vec::with_capacity(matchups.len());
            for h in handles {
                all.extend(h.join().unwrap());
            }
            all
        });

        // Aggregate fitness per genome
        let mut pts = vec![0.0f64; pop_size];
        let mut games = vec![0.0f64; pop_size];
        let mut avg_plies = vec![0.0f64; pop_size];
        let mut checks = vec![0.0f64; pop_size];

        for (wi, bi, wp, bp, plies, ch) in results {
            pts[wi] += wp;
            games[wi] += 1.0;
            avg_plies[wi] += plies as f64;
            checks[wi] += ch as f64;

            pts[bi] += bp;
            games[bi] += 1.0;
            avg_plies[bi] += plies as f64;
            checks[bi] += ch as f64;
        }

        let mut scored: Vec<(usize, f64)> = (0..pop_size)
            .map(|i| {
                let g_cnt = games[i].max(1.0);
                let win_rate = pts[i] / g_cnt;
                let plies = avg_plies[i] / g_cnt;
                let chk = checks[i] / g_cnt;
                let style_bonus = match cfg.style {
                    EvolutionStyle::Balanced => 0.0,
                    EvolutionStyle::Aggressive => {
                        let speed = (1.0 - (plies / 110.0)).clamp(0.0, 1.0) * 0.12;
                        let chk_b = (chk / 12.0).clamp(0.0, 1.0) * 0.08;
                        speed + chk_b
                    }
                    EvolutionStyle::Fortress => {
                        let solid = (plies / 100.0).clamp(0.0, 1.0) * 0.10;
                        solid + (population[i].king_shelter as f64 / 45.0) * 0.05
                    }
                    EvolutionStyle::Chaotic => {
                        let tension = (-population[i].trade_bias as f64 / 35.0).clamp(0.0, 1.0) * 0.08;
                        tension + (chk / 14.0).clamp(0.0, 1.0) * 0.07
                    }
                };
                (i, win_rate * 100.0 + style_bonus * 100.0)
            })
            .collect();

        scored.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());

        let best_idx = scored[0].0;
        let best_fit = scored[0].1;
        let mean_fit = scored.iter().map(|s| s.1).sum::<f64>() / pop_size as f64;
        history.push(GenerationSummary {
            generation: gen + 1,
            best_fitness: best_fit,
            mean_fitness: mean_fit,
            best_name: population[best_idx].name.clone(),
        });

        if gen + 1 == cfg.generations {
            let mut champ = population[best_idx].clone();
            champ.name = format!("Evolved-{:?}-G{}", cfg.style, cfg.generations);
            return EvolutionResult { champion: champ, history };
        }

        // Elitism (top 20%) + Tournament Selection + BLX-alpha Crossover
        let elite_count = (pop_size / 5).max(2);
        let mut next_pop = Vec::with_capacity(pop_size);
        for &(idx, _) in scored.iter().take(elite_count) {
            next_pop.push(population[idx].clone());
        }
        while next_pop.len() < pop_size {
            let p1 = tournament_pick(&scored, &mut rng);
            let p2 = tournament_pick(&scored, &mut rng);
            let child = PersonalityGenome::crossover_and_mutate(
                &population[p1],
                &population[p2],
                0.3,
                0.28,
                0.10,
                &mut rng,
                format!("Gen{}-{}", gen + 1, next_pop.len()),
            );
            next_pop.push(child);
        }
        population = next_pop;
    }

    EvolutionResult {
        champion: population.into_iter().next().unwrap(),
        history,
    }
}

fn tournament_pick(scored: &[(usize, f64)], rng: &mut SplitMix64) -> usize {
    let mut best = scored[(rng.next_u64() as usize) % scored.len()];
    for _ in 0..2 {
        let cand = scored[(rng.next_u64() as usize) % scored.len()];
        if cand.1 > best.1 {
            best = cand;
        }
    }
    best.0
}
