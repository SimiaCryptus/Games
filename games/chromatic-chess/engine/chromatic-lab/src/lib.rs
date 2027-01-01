pub mod arena;
pub mod evolve;

pub use arena::{analyze_variant, play_game, GameOutcome, VariantMetricsReport};
pub use evolve::{evolve_genomes, EvolutionConfig, EvolutionResult, EvolutionStyle, GenerationSummary};

#[cfg(test)]
mod tests {
    use super::*;
    use chromatic_core::{VariantConfig, VariantPreset};

    #[test]
    fn analyzes_mini_blitz_and_evolves_fast() {
        let cfg = VariantConfig::from_preset(VariantPreset::MiniBlitz, 1);
        let report = analyze_variant(&cfg, 4, 1_500, 2);
        assert_eq!(report.games_played, 4);
        assert!(report.playability_score >= 0.0 && report.playability_score <= 100.0);

        let evo = evolve_genomes(
            &cfg,
            &EvolutionConfig {
                population_size: 6,
                generations: 2,
                matches_per_genome: 2,
                nodes_per_move: 1_000,
                style: EvolutionStyle::Aggressive,
                threads: 2,
                seed: 77,
            },
        );
        assert_eq!(evo.history.len(), 2);
        assert!(evo.champion.to_json().contains("w_pawn"));
    }
}
