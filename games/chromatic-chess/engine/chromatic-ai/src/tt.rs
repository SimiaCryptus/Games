use chromatic_core::Move;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u8)]
pub enum TTFlag {
    Empty = 0,
    Exact = 1,
    Lower = 2,
    Upper = 3,
}

#[derive(Clone, Copy, Debug)]
pub struct TTEntry {
    pub key: u64,
    pub best_move: Option<Move>,
    pub score: i32,
    pub depth: i8,
    pub flag: TTFlag,
}

impl Default for TTEntry {
    fn default() -> Self {
        Self {
            key: 0,
            best_move: None,
            score: 0,
            depth: -1,
            flag: TTFlag::Empty,
        }
    }
}

pub struct TranspositionTable {
    entries: Vec<TTEntry>,
    mask: usize,
}

impl TranspositionTable {
    pub fn with_mb(mb: usize) -> Self {
        let bytes = mb.max(1) * 1024 * 1024;
        let entry_size = std::mem::size_of::<TTEntry>().max(1);
        let raw_count = (bytes / entry_size).max(1024);
        let count = raw_count.next_power_of_two() >> 1;
        let count = count.max(1024);
        Self {
            entries: vec![TTEntry::default(); count],
            mask: count - 1,
        }
    }

    pub fn clear(&mut self) {
        for e in &mut self.entries {
            *e = TTEntry::default();
        }
    }

    #[inline]
    pub fn probe(&self, key: u64) -> Option<TTEntry> {
        let entry = self.entries[(key as usize) & self.mask];
        if entry.flag != TTFlag::Empty && entry.key == key {
            Some(entry)
        } else {
            None
        }
    }

    #[inline]
    pub fn store(&mut self, key: u64, best_move: Option<Move>, score: i32, depth: i8, flag: TTFlag) {
        let idx = (key as usize) & self.mask;
        let existing = &mut self.entries[idx];
        if existing.flag == TTFlag::Empty || existing.key != key || depth >= existing.depth {
            *existing = TTEntry { key, best_move, score, depth, flag };
        }
    }
}
