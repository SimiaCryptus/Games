pub mod eval;
pub mod genome;
pub mod search;
pub mod tt;

pub use eval::evaluate;
pub use genome::{PersonalityGenome, GENE_BOUNDS, GENE_COUNT};
pub use search::{SearchLimits, SearchResult, Searcher, INF_SCORE, MATE_SCORE};
pub use tt::TranspositionTable;

#[cfg(test)]
mod tests {
    use super::*;
    use chromatic_core::{from_fen_x, move_to_uci, Board, VariantConfig, VariantPreset};

    #[test]
    fn finds_mate_in_one() {
        // Classic back-rank mate in 1: Rd1->d8#
        let mut board = from_fen_x("6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1").unwrap();
        let mut searcher = Searcher::new(4);
        let res = searcher.search(
            &mut board,
            &PersonalityGenome::grandmaster(),
            &SearchLimits { max_depth: 3, max_nodes: 20_000, ..Default::default() },
        );
        let uci = move_to_uci(&board, res.best_move.unwrap());
        assert_eq!(uci, "d1d8");
        assert!(res.score_cp > MATE_SCORE - 10);
    }

    #[test]
    fn genome_json_roundtrip() {
        let g = PersonalityGenome::berserker();
        let json = g.to_json();
        let g2 = PersonalityGenome::from_json(&json);
        assert_eq!(g2.name, "Berserker");
        assert!((g.king_attack_weight - g2.king_attack_weight).abs() < 0.01);
        assert!((g.contempt_cp - g2.contempt_cp).abs() < 0.01);
    }

    #[test]
    fn searches_exotic_citadel_cleanly() {
        let mut board = Board::from_config(VariantConfig::from_preset(VariantPreset::ExoticCitadel, 0));
        let mut searcher = Searcher::new(4);
        let res = searcher.search(
            &mut board,
            &PersonalityGenome::chromatic_sniper(),
            &SearchLimits { max_depth: 3, max_nodes: 8_000, ..Default::default() },
        );
        assert!(res.best_move.is_some());
    }
}
