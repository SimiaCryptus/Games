use crate::climate::Atmosphere;
use crate::grid::{GridTopology, HexSphereGrid};
use crate::params::SimParams;
use crate::rng::Rng;

pub const MAX_FACTIONS: usize = 12;

pub struct CivStepOutput {
    pub total_pop_millions: f32,
    pub max_tech_tier: u8,
    pub mean_stress: f32,
    pub active_war_cells: u32,
    pub nuke_detonations: u32,
    pub co2_emitted: f32,
    pub fossil_remaining: f32,
}

/// Layer 3 Antagonistic Intelligent Life (Spatially Explicit HANDY + Resource Warfare CA).
///
/// Embodies the "at first an achievement, then a disaster" arc:
/// - Act I (Achievement): River-valley settlements, agrarian expansion, warm city lights.
/// - Act II (Great Acceleration): Exponential population maximization, buried fossil-carbon
///   extraction, deforestation, CO2 & toxin emissions, delayed feedback overshoot.
/// - Act III (Resource Wars & Collapse): Scarcity stress ignites border wars and (at Atomic+)
///   nuclear exchanges -> radiation craters + nuclear winter aerosols -> population crash.
/// - Act IV (Deep-Time Aftermath): Ruins decay, biosphere slowly recovers.
#[allow(clippy::too_many_arguments)]
pub fn step_civilization(
    grid: &HexSphereGrid,
    params: &SimParams,
    atmo: &mut Atmosphere,
    elevation: &[f32],
    sea_level: f32,
    temp_c: &[f32],
    moisture: &[f32],
    ice: &[f32],
    river_flux: &[f32],
    soil_fertility: &mut [f32],
    fossil_carbon: &mut [f32],
    flora_cover: &[f32],
    faction_id: &mut [u8],
    pop_density: &mut [f32],
    pop_scratch: &mut [f32],
    tech_tier: &mut [u8],
    scarcity_stress: &mut [f32],
    war_intensity: &mut [f32],
    local_pollution: &mut [f32],
    radiation: &mut [f32],
    civ_rate: f32,
    consumption_mult: f32,
    war_mult: f32,
    allow_nukes: bool,
    rng: &mut Rng,
) -> CivStepOutput {
    let n = grid.len();
    pop_scratch.copy_from_slice(pop_density);

    let mut total_pop_units = 0.0f32;
    let mut max_tech = 0u8;
    let mut stress_sum = 0.0f32;
    let mut inhabited_area = 0.0f32;
    let mut active_war_cells = 0u32;
    let mut nuke_detonations = 0u32;
    let mut co2_emitted = 0.0f32;
    let mut toxins_emitted = 0.0f32;
    let mut fossil_remaining = 0.0f32;

    for i in 0..n {
        let w = grid.cell_area(i) / grid.total_area;
        fossil_remaining += fossil_carbon[i] * w;

        // Decay local radiation & pollution very slowly over deep time
        radiation[i] = (radiation[i] * (1.0 - 0.008 * civ_rate.min(2.0))).max(0.0);
        local_pollution[i] = (local_pollution[i] * (1.0 - 0.012 * civ_rate.min(2.0))).max(0.0);
        war_intensity[i] = (war_intensity[i] * 0.82).max(0.0);

        let pop = pop_density[i];
        if pop <= 0.0005 {
            if faction_id[i] != 0 {
                faction_id[i] = 0;
                tech_tier[i] = 0;
                scarcity_stress[i] = 0.0;
            }
            continue;
        }

        // Flooded by sea-level rise!
        if elevation[i] <= sea_level {
            pop_scratch[i] = (pop * 0.25).max(0.0);
            if pop_scratch[i] < 0.002 {
                pop_scratch[i] = 0.0;
                faction_id[i] = 0;
            }
            continue;
        }

        let tier = tech_tier[i].max(1);
        max_tech = max_tech.max(tier);

        // 1. Local renewable carrying capacity (climate + soil + river + low pollution/radiation)
        let t_ok = if temp_c[i] < -10.0 || temp_c[i] > 42.0 {
            0.05
        } else {
            let dt = (temp_c[i] - 16.0) / 17.0;
            (-0.5 * dt * dt).exp()
        };
        let water_ok = (moisture[i] * 0.85 + river_flux[i] * 0.65).clamp(0.05, 1.3);
        let ice_ok = (1.0 - ice[i] * 0.92).max(0.04);
        let health_ok = (1.0 - local_pollution[i] * 0.65 - radiation[i] * 1.4 - atmo.toxins * 0.45)
            .clamp(0.02, 1.0);
        let o2_ok = if atmo.o2 < 0.10 {
            (atmo.o2 / 0.10).clamp(0.05, 1.0)
        } else {
            1.0
        };

        let renewable_k =
            (0.18 + 0.55 * soil_fertility[i] + 0.22 * flora_cover[i]) * t_ok * water_ok * ice_ok * health_ok * o2_ok;

        // 2. Fossil-fuel energy multiplier (Industrial+ tiers tap buried fossil_carbon to overshoot natural limits!)
        let fossil_boost = if tier >= 4 && fossil_carbon[i] > 0.005 {
            let extract =
                (pop * params.fossil_extract_rate * consumption_mult * civ_rate).min(fossil_carbon[i]);
            fossil_carbon[i] = (fossil_carbon[i] - extract).max(0.0);
            co2_emitted += extract * w * params.fossil_co2_factor;
            toxins_emitted += extract * w * 3.2;
            local_pollution[i] = (local_pollution[i] + extract * 1.9).min(1.0);
            (params.fossil_k_base + extract * params.fossil_k_gain).min(1.45)
        } else {
            // Even without local fossil reserves, industrial/atomic cells burn dirty energy
            if tier >= 4 {
                co2_emitted += pop * w * params.unmined_dirty_co2 * consumption_mult * civ_rate;
                local_pollution[i] = (local_pollution[i] + pop * 0.018 * consumption_mult * civ_rate).min(1.0);
            }
            0.0
        };

        // Effective carrying capacity (temporary overshoot via fossil fuels)
        let tech_k_bonus = match tier {
            1 => 0.65,
            2 => 1.05,
            3 => 1.35,
            4 => 1.85,
            5 => 2.15,
            _ => 2.25,
        };
        let effective_k = (renewable_k * tech_k_bonus + fossil_boost).clamp(0.01, 2.6);

        // 3. Innate ecological antagonism: farming/sprawl steadily degrades soil fertility
        let soil_drain =
            pop * (params.soil_depletion_base + 0.0020 * (tier as f32)) * consumption_mult * civ_rate;
        soil_fertility[i] = (soil_fertility[i] - soil_drain).clamp(0.02, 1.0);

        // 4. Scarcity stress (HANDY overshoot ratio: demand / carrying capacity)
        let overshoot_ratio = pop / effective_k.max(0.02);
        let target_stress = ((overshoot_ratio - 0.58) * 1.25 + local_pollution[i] * 0.40 + radiation[i] * 0.95)
            .clamp(0.0, 1.6);
        scarcity_stress[i] = (scarcity_stress[i] * 0.84 + target_stress * 0.16).clamp(0.0, 1.6);

        // 5. Population dynamics: relentless growth when below K, sharp famine/collapse when overshot!
        let base_growth = params.civ_base_growth * civ_rate * (0.85 + 0.15 * consumption_mult);
        let mut next_pop = if overshoot_ratio < 1.0 {
            pop + pop * base_growth * (1.0 - overshoot_ratio * 0.78)
        } else {
            // Overshoot crash: famine + toxic/climate collapse
            let crash_rate =
                (overshoot_ratio - 1.0) * params.overshoot_crash_rate * civ_rate + radiation[i] * 0.28;
            pop * (1.0 - crash_rate.min(0.45))
        };

        // 6. Tech progression (upward ratchet during surplus; regression only under extreme collapse)
        let advance_prob = match tier {
            1 => 0.016,
            2 => 0.013,
            3 => 0.011,
            4 => 0.009,
            5 => 0.006,
            _ => 0.0,
        };
        if tier < 6 && pop > 0.14 && scarcity_stress[i] < 0.85 && rng.next_f32() < advance_prob * civ_rate {
            tech_tier[i] = tier + 1;
        } else if tier > 2 && pop < 0.03 && scarcity_stress[i] > 0.95 && rng.next_f32() < 0.04 * civ_rate {
            tech_tier[i] = tier - 1;
        }

        // 7. Expansion, migration, and Resource Warfare with hexagonal neighbors
        let my_fac = faction_id[i];
        for &nb in grid.neighbors(i) {
            if elevation[nb] <= sea_level {
                continue;
            }
            let nb_fac = faction_id[nb];
            if nb_fac == 0 {
                // Colonize empty land (occasionally splintering into a new rival faction)
                if next_pop > 0.14 && temp_c[nb] > -6.0 && temp_c[nb] < 38.0 && radiation[nb] < 0.3 {
                    let migrate = (next_pop * 0.035 * civ_rate).min(0.06);
                    pop_scratch[nb] = (pop_scratch[nb] + migrate).min(1.8);
                    next_pop -= migrate * 0.35;
                    let new_fac = if rng.next_f32() < 0.035 {
                        (rng.range_usize(MAX_FACTIONS) as u8) + 1
                    } else {
                        my_fac
                    };
                    faction_id[nb] = new_fac;
                    tech_tier[nb] = tech_tier[nb].max(tier);
                }
            } else if nb_fac == my_fac {
                // Technology diffusion within same faction
                if tier > tech_tier[nb] && rng.next_f32() < 0.12 * civ_rate {
                    tech_tier[nb] = tier;
                }
            } else {
                // Rival faction border! High scarcity stress ignites resource wars
                let border_stress = (scarcity_stress[i] + scarcity_stress[nb]) * 0.5;
                let war_prob = ((border_stress - params.war_stress_threshold).max(0.0)
                    * params.war_prob_gain
                    * war_mult
                    * civ_rate)
                    .min(0.65);
                if rng.next_f32() < war_prob {
                    active_war_cells += 1;
                    let w_sev = (0.35 + border_stress * 0.45).clamp(0.2, 1.0);
                    war_intensity[i] = war_intensity[i].max(w_sev);
                    war_intensity[nb] = war_intensity[nb].max(w_sev);

                    // Conventional war casualties & pollution
                    next_pop *= 1.0 - 0.14 * w_sev;
                    pop_scratch[nb] *= 1.0 - 0.16 * w_sev;
                    local_pollution[i] = (local_pollution[i] + 0.08 * w_sev).min(1.0);
                    soil_fertility[nb] = (soil_fertility[nb] - 0.06 * w_sev).max(0.02);

                    // Stronger/higher-tech faction captures weakened tile
                    if next_pop * (tier as f32) > pop_scratch[nb] * (tech_tier[nb].max(1) as f32) * 1.15 {
                        faction_id[nb] = my_fac;
                    }

                    // Thermonuclear escalation at Atomic/Late-Anthropocene tiers under existential stress!
                    if allow_nukes
                        && tier >= 5
                        && border_stress > params.nuke_stress_threshold
                        && rng.next_f32() < params.nuke_prob_gain * war_mult * civ_rate
                    {
                        nuke_detonations += 1;
                        // Detonate on rival tile & splash neighbors
                        radiation[nb] = (radiation[nb] + 0.85).min(1.0);
                        local_pollution[nb] = 1.0;
                        pop_scratch[nb] *= 0.12;
                        war_intensity[nb] = 1.0;
                        for &spl in grid.neighbors(nb) {
                            radiation[spl] = (radiation[spl] + 0.32).min(1.0);
                            pop_scratch[spl] *= 0.55;
                        }
                        // Loft stratospheric soot -> Nuclear Winter!
                        atmo.aerosols = (atmo.aerosols + params.nuke_aerosol_shock).min(0.92);
                        atmo.toxins = (atmo.toxins + 0.035).min(1.0);
                    }
                }
            }
        }

        if next_pop < 0.002 {
            next_pop = 0.0;
            faction_id[i] = 0;
            tech_tier[i] = 0;
        }
        pop_scratch[i] = next_pop.clamp(0.0, 2.0);
        total_pop_units += pop_scratch[i] * w;
        stress_sum += scarcity_stress[i] * w;
        inhabited_area += w;
    }

    pop_density.copy_from_slice(pop_scratch);

    // Apply civilization atmospheric emissions
    atmo.co2 = (atmo.co2 + co2_emitted).clamp(0.02, 2.5);
    atmo.toxins = (atmo.toxins + toxins_emitted).clamp(0.0, 1.0);

    let mean_stress = if inhabited_area > 1e-4 {
        stress_sum / inhabited_area
    } else {
        0.0
    };

    // Scale normalized pop units into realistic planetary population (millions)
    let total_pop_millions = total_pop_units * params.pop_scale_millions;

    CivStepOutput {
        total_pop_millions,
        max_tech_tier: max_tech,
        mean_stress,
        active_war_cells,
        nuke_detonations,
        co2_emitted,
        fossil_remaining,
    }
}
