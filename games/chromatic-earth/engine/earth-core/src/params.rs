/// Centralized, JSON-serializable physical, ecological, and socio-economic parameters
/// for the coupled 3-layer Chromatic Earth Cellular Automaton.
///
/// Enables reproducible A/B comparisons (`baseline_v0` vs `calibrated_v1`),
/// automated CLI parameter sweeps, sensitivity analysis, and external JSON tuning.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SimParams {
    // --- Layer 1 & 2: Geochemistry & Climate ---
    pub radiative_offset_c: f32,
    pub radiative_gain_c: f32,
    pub co2_greenhouse_gain: f32,
    pub ch4_greenhouse_gain: f32,
    pub lapse_rate_c: f32,
    pub aerosol_dimming: f32,
    pub volcanic_outgas_rate: f32,
    pub silicate_weathering_rate: f32,

    // --- Layer 3a: Biosphere & Evolutionary Ecology ---
    pub bio_death_rate: f32,
    pub speciation_rate: f32,
    pub speciation_min_suit: f32,
    pub speciation_min_ancestor: f32,
    pub o2_flux_scale: f32,
    pub o2_passive_decay: f32,
    pub o2_wildfire_threshold: f32,
    pub co2_bio_drawdown_scale: f32,
    pub sapience_rate: f32,
    pub sapience_min_biomass: f32,

    // --- Layer 3b: Antagonistic Civilization (HANDY & Resource Warfare) ---
    pub pop_scale_millions: f32,
    pub civ_base_growth: f32,
    pub fossil_extract_rate: f32,
    pub fossil_k_base: f32,
    pub fossil_k_gain: f32,
    pub fossil_co2_factor: f32,
    pub unmined_dirty_co2: f32,
    pub soil_depletion_base: f32,
    pub overshoot_crash_rate: f32,
    pub war_stress_threshold: f32,
    pub war_prob_gain: f32,
    pub nuke_stress_threshold: f32,
    pub nuke_prob_gain: f32,
    pub nuke_aerosol_shock: f32,
}

impl Default for SimParams {
    fn default() -> Self {
        Self::calibrated_v1()
    }
}

impl SimParams {
    /// Exact pre-calibration parameter vector (`v0`) preserved for reproducible before/after benchmarks.
    pub const fn baseline_v0() -> Self {
        Self {
            radiative_offset_c: -55.0,
            radiative_gain_c: 78.0,
            co2_greenhouse_gain: 22.0,
            ch4_greenhouse_gain: 14.0,
            lapse_rate_c: 34.0,
            aerosol_dimming: 0.48,
            volcanic_outgas_rate: 0.0045,
            silicate_weathering_rate: 0.0018,

            bio_death_rate: 0.045,
            speciation_rate: 0.0022,
            speciation_min_suit: 0.38,
            speciation_min_ancestor: 0.18,
            o2_flux_scale: 2.4,
            o2_passive_decay: 0.0012,
            o2_wildfire_threshold: 0.22,
            co2_bio_drawdown_scale: 0.45,
            sapience_rate: 0.00025,
            sapience_min_biomass: 0.28,

            pop_scale_millions: 22_000.0,
            civ_base_growth: 0.11,
            fossil_extract_rate: 0.014,
            fossil_k_base: 0.45,
            fossil_k_gain: 38.0,
            fossil_co2_factor: 14.0,
            unmined_dirty_co2: 0.055,
            soil_depletion_base: 0.0028,
            overshoot_crash_rate: 0.16,
            war_stress_threshold: 0.35,
            war_prob_gain: 0.18,
            nuke_stress_threshold: 0.62,
            nuke_prob_gain: 0.028,
            nuke_aerosol_shock: 0.09,
        }
    }

    /// CLI-recalibrated parameter vector (`v1`) balancing temperate Earth equilibrium (15–20 C),
    /// full 11-clade marine-to-terrestrial radiation, natural sapience emergence, Earth-scale
    /// multi-billion Anthropocene boom/bust pacing, and post-collapse Act IV biosphere survival.
    pub const fn calibrated_v1() -> Self {
        Self {
            radiative_offset_c: -48.6,
            radiative_gain_c: 73.5,
            co2_greenhouse_gain: 19.5,
            ch4_greenhouse_gain: 11.0,
            lapse_rate_c: 30.0,
            aerosol_dimming: 0.50,
            volcanic_outgas_rate: 0.0044,
            silicate_weathering_rate: 0.0022,

            bio_death_rate: 0.023,
            speciation_rate: 0.0320,
            speciation_min_suit: 0.10,
            speciation_min_ancestor: 0.06,
            o2_flux_scale: 2.10,
            o2_passive_decay: 0.0015,
            o2_wildfire_threshold: 0.205,
            co2_bio_drawdown_scale: 0.15,
            sapience_rate: 0.0018,
            sapience_min_biomass: 0.09,

            pop_scale_millions: 68_000.0,
            civ_base_growth: 0.075,
            fossil_extract_rate: 0.0085,
            fossil_k_base: 0.48,
            fossil_k_gain: 36.0,
            fossil_co2_factor: 9.8,
            unmined_dirty_co2: 0.018,
            soil_depletion_base: 0.0022,
            overshoot_crash_rate: 0.18,
            war_stress_threshold: 0.42,
            war_prob_gain: 0.15,
            nuke_stress_threshold: 0.73,
            nuke_prob_gain: 0.0075,
            nuke_aerosol_shock: 0.075,
        }
    }

    pub fn named_fields(&self) -> [(&'static str, f32); 32] {
        [
            ("radiative_offset_c", self.radiative_offset_c),
            ("radiative_gain_c", self.radiative_gain_c),
            ("co2_greenhouse_gain", self.co2_greenhouse_gain),
            ("ch4_greenhouse_gain", self.ch4_greenhouse_gain),
            ("lapse_rate_c", self.lapse_rate_c),
            ("aerosol_dimming", self.aerosol_dimming),
            ("volcanic_outgas_rate", self.volcanic_outgas_rate),
            ("silicate_weathering_rate", self.silicate_weathering_rate),
            ("bio_death_rate", self.bio_death_rate),
            ("speciation_rate", self.speciation_rate),
            ("speciation_min_suit", self.speciation_min_suit),
            ("speciation_min_ancestor", self.speciation_min_ancestor),
            ("o2_flux_scale", self.o2_flux_scale),
            ("o2_passive_decay", self.o2_passive_decay),
            ("o2_wildfire_threshold", self.o2_wildfire_threshold),
            ("co2_bio_drawdown_scale", self.co2_bio_drawdown_scale),
            ("sapience_rate", self.sapience_rate),
            ("sapience_min_biomass", self.sapience_min_biomass),
            ("pop_scale_millions", self.pop_scale_millions),
            ("civ_base_growth", self.civ_base_growth),
            ("fossil_extract_rate", self.fossil_extract_rate),
            ("fossil_k_base", self.fossil_k_base),
            ("fossil_k_gain", self.fossil_k_gain),
            ("fossil_co2_factor", self.fossil_co2_factor),
            ("unmined_dirty_co2", self.unmined_dirty_co2),
            ("soil_depletion_base", self.soil_depletion_base),
            ("overshoot_crash_rate", self.overshoot_crash_rate),
            ("war_stress_threshold", self.war_stress_threshold),
            ("war_prob_gain", self.war_prob_gain),
            ("nuke_stress_threshold", self.nuke_stress_threshold),
            ("nuke_prob_gain", self.nuke_prob_gain),
            ("nuke_aerosol_shock", self.nuke_aerosol_shock),
        ]
    }

    pub fn set_field(&mut self, name: &str, val: f32) -> bool {
        match name {
            "radiative_offset_c" => self.radiative_offset_c = val,
            "radiative_gain_c" => self.radiative_gain_c = val,
            "co2_greenhouse_gain" => self.co2_greenhouse_gain = val,
            "ch4_greenhouse_gain" => self.ch4_greenhouse_gain = val,
            "lapse_rate_c" => self.lapse_rate_c = val,
            "aerosol_dimming" => self.aerosol_dimming = val,
            "volcanic_outgas_rate" => self.volcanic_outgas_rate = val,
            "silicate_weathering_rate" => self.silicate_weathering_rate = val,
            "bio_death_rate" => self.bio_death_rate = val,
            "speciation_rate" => self.speciation_rate = val,
            "speciation_min_suit" => self.speciation_min_suit = val,
            "speciation_min_ancestor" => self.speciation_min_ancestor = val,
            "o2_flux_scale" => self.o2_flux_scale = val,
            "o2_passive_decay" => self.o2_passive_decay = val,
            "o2_wildfire_threshold" => self.o2_wildfire_threshold = val,
            "co2_bio_drawdown_scale" => self.co2_bio_drawdown_scale = val,
            "sapience_rate" => self.sapience_rate = val,
            "sapience_min_biomass" => self.sapience_min_biomass = val,
            "pop_scale_millions" => self.pop_scale_millions = val,
            "civ_base_growth" => self.civ_base_growth = val,
            "fossil_extract_rate" => self.fossil_extract_rate = val,
            "fossil_k_base" => self.fossil_k_base = val,
            "fossil_k_gain" => self.fossil_k_gain = val,
            "fossil_co2_factor" => self.fossil_co2_factor = val,
            "unmined_dirty_co2" => self.unmined_dirty_co2 = val,
            "soil_depletion_base" => self.soil_depletion_base = val,
            "overshoot_crash_rate" => self.overshoot_crash_rate = val,
            "war_stress_threshold" => self.war_stress_threshold = val,
            "war_prob_gain" => self.war_prob_gain = val,
            "nuke_stress_threshold" => self.nuke_stress_threshold = val,
            "nuke_prob_gain" => self.nuke_prob_gain = val,
            "nuke_aerosol_shock" => self.nuke_aerosol_shock = val,
            _ => return false,
        }
        true
    }

    pub fn to_json_pretty(&self, label: &str) -> String {
        let fields = self.named_fields();
        let mut s = format!("{{\n  \"version\": \"{}\",\n  \"parameters\": {{\n", label);
        for (i, (k, v)) in fields.iter().enumerate() {
            let comma = if i + 1 < fields.len() { "," } else { "" };
            s.push_str(&format!("    \"{}\": {:.6}{}\n", k, v, comma));
        }
        s.push_str("  }\n}\n");
        s
    }

    /// Lightweight zero-dep flat JSON key:number loader (overrides matching fields on `base`).
    pub fn from_json_str(raw: &str, base: Self) -> Self {
        let mut out = base;
        for line in raw.lines() {
            let trimmed = line.trim().trim_end_matches(',');
            if let Some((k_part, v_part)) = trimmed.split_once(':') {
                let key = k_part.trim().trim_matches('"');
                if let Ok(val) = v_part.trim().parse::<f32>() {
                    out.set_field(key, val);
                }
            }
        }
        out
    }
}
