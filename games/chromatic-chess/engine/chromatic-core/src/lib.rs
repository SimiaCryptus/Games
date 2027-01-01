pub mod bitboard;
pub mod board;
pub mod fen;
pub mod layout;
pub mod movegen;
pub mod piece;
pub mod topology;

pub use bitboard::Bitboard;
pub use board::{Board, CastlingRights, Move, UndoInfo, FLAG_CASTLE_KING, FLAG_CASTLE_QUEEN, FLAG_DOUBLE_PAWN, FLAG_EN_PASSANT, FLAG_NORMAL, FLAG_RIFLE};
pub use fen::{algebraic_to_sq, from_fen_x, move_from_uci, move_to_san, move_to_uci, sq_to_algebraic, to_fen_x};
pub use layout::{SplitMix64, VariantConfig, VariantPreset};
pub use movegen::GameStatus;
pub use piece::{Color, MoveAtom, MoveMode, Piece, PieceKind, NUM_PIECE_KINDS};
pub use topology::{HexGrid, RectGrid, Topology, HEX_DIAG_DIRS, HEX_KNIGHT_DIRS, HEX_ORTHO_DIRS};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn perft_classic_startpos() {
        let mut board = Board::from_config(VariantConfig::from_preset(VariantPreset::Classic, 0));
        assert_eq!(board.perft(1), 20);
        assert_eq!(board.perft(2), 400);
        assert_eq!(board.perft(3), 8902);
        assert_eq!(board.perft(4), 197281);
    }

    #[test]
    fn perft_kiwipete() {
        let mut board = from_fen_x(
            "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
        )
        .unwrap();
        assert_eq!(board.perft(1), 48);
        assert_eq!(board.perft(2), 2039);
        assert_eq!(board.perft(3), 97862);
    }

    #[test]
    fn fen_roundtrip_classic_and_custom() {
        let b = Board::from_config(VariantConfig::from_preset(VariantPreset::Classic, 0));
        let f = to_fen_x(&b);
        assert_eq!(f, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
        let b2 = from_fen_x(&f).unwrap();
        assert_eq!(b.hash, b2.hash);

        let cap = Board::from_config(VariantConfig::from_preset(VariantPreset::Capablanca, 0));
        let cf = to_fen_x(&cap);
        assert!(cf.starts_with("[10x8] "));
        let cap2 = from_fen_x(&cf).unwrap();
        assert_eq!(cap.grid.width, cap2.grid.width);
        assert_eq!(cap.grid.height, cap2.grid.height);
        assert_eq!(cap.hash, cap2.hash);
    }

    #[test]
    fn exotic_pieces_move_generation() {
        // Test Archer rifle capture without moving
        let mut b = from_fen_x("4k3/8/8/5p2/8/3H4/8/4K3 w - - 0 1").unwrap();
        let moves = b.generate_legal_moves();
        let rifle = moves.iter().find(|m| m.flags == FLAG_RIFLE).copied();
        assert!(rifle.is_some(), "Archer should have diagonal rifle capture on f5");
        let rm = rifle.unwrap();
        let undo = b.make_move(rm);
        assert!(b.mailbox[rm.from as usize].is_some(), "Archer stays on origin square");
        assert!(b.mailbox[rm.to as usize].is_none(), "Target removed by rifle shot");
        b.unmake_move(rm, undo);
        assert!(b.mailbox[rm.to as usize].is_some(), "Unmake restores target");

        // Test Jester mimics friendly Knight into empty squares
        let mut jb = from_fen_x("4k3/8/8/8/3J4/8/8/1N2K3 w - - 0 1").unwrap();
        let jmoves = jb.generate_legal_moves();
        let d4 = algebraic_to_sq(&jb, "d4").unwrap();
        let f5 = algebraic_to_sq(&jb, "f5").unwrap();
        assert!(
            jmoves.iter().any(|m| m.from == d4 && m.to == f5),
            "Jester should mimic friendly Knight move d4->f5"
        );
    }

    #[test]
    fn all_presets_initialize_with_legal_moves() {
        for preset in [
            VariantPreset::Classic,
            VariantPreset::MiniBlitz,
            VariantPreset::Capablanca,
            VariantPreset::GrandChromatic,
            VariantPreset::ExoticCitadel,
            VariantPreset::AmazonDuel,
            VariantPreset::Chess960,
            VariantPreset::ChromaticRandom,
            VariantPreset::HexGlinski,
            VariantPreset::HexChromatic,
        ] {
            let mut b = Board::from_config(VariantConfig::from_preset(preset, 42));
            let legal = b.generate_legal_moves();
            assert!(!legal.is_empty(), "Preset {:?} has no legal moves", preset);
        }
    }

    #[test]
    fn hex_glinski_geometry_and_legal_moves() {
        let mut b = Board::from_config(VariantConfig::from_preset(VariantPreset::HexGlinski, 0));
        assert!(b.is_hex());
        assert_eq!(b.num_squares(), 91);
        assert_eq!(b.occ[0].count_ones(), 18, "White starts with 18 pieces in Glinski Hex");
        assert_eq!(b.occ[1].count_ones(), 18, "Black starts with 18 pieces in Glinski Hex");
        let legal = b.generate_legal_moves();
        assert!(legal.len() >= 25, "Glinski Hex should have rich opening mobility, got {}", legal.len());
        // Make and unmake first legal move, verify exact hash restoration
        let h0 = b.hash;
        let mv = legal[0];
        let undo = b.make_move(mv);
        b.unmake_move(mv, undo);
        assert_eq!(b.hash, h0);
    }
}
