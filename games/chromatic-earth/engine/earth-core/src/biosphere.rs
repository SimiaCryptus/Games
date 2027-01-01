use crate::climate::Atmosphere;
use crate::grid::{GridTopology, HexSphereGrid};
use crate::pack::{BiospherePack, Domain, Habitat};
use crate::params::SimParams;
use crate::rng::Rng;

pub struct BiosphereStepOutput {
    pub sapient_spark_cell: Option<(usize, usize)>, // (cell_idx, clade_id)
    pub total_biomass: f32,
    pub biodiversity_index: f32,
    pub clade_totals: Vec<f32>,
}

/// Layer 3 Ecology: Data-driven clade suitability, logistic growth, spatial dispersal,
/// trophic coupling, speciation, gas fluxes (Great Oxidation), albedo modulation, and fossil burial.
#[allow(clippy::too_many_arguments)]
pub fn step_biosphere(
    grid: &HexSphereGrid,
    params: &SimParams,
    pack: &BiospherePack,
    atmo: &mut Atmosphere,
    elevation: &[f32],
    sea_level: f32,
    temp_c: &[f32],
    moisture: &[f32],
    ice: &[f32],
    soil_fertility: &mut [f32],
    fossil_carbon: &mut [f32],
    local_pollution: &[f32],
    radiation: &[f32],
    pop_density: &[f32],
    clade_bio: &mut [f32],     // flattened [clade * n + idx]
    clade_scratch: &mut [f32], // flattened [clade * n + idx]
    flora_cover: &mut [f32],
    flora_albedo: &mut [f32],
    dominant_clade: &mut [u8],
    evo_rate: f32,
    allow_sapience: bool,
    has_sapience: bool,
    is_daisyworld: bool,
    rng: &mut Rng,
) -> BiosphereStepOutput {
    let n = grid.len();
    let num_clades = pack.clades.len();
    clade_scratch.copy_from_slice(clade_bio);

    let mut d_o2 = 0.0f32;
    let mut d_co2 = 0.0f32;
    let mut d_ch4 = 0.0f32;
    let mut clade_totals = vec![0.0f32; num_clades];
    let mut sapient_spark_cell: Option<(usize, usize)> = None;

    // Pre-compute producer totals per cell for trophic grazing/predation
    let mut ocean_prod = vec![0.0f32; n];
    let mut land_prod = vec![0.0f32; n];
    let mut land_grazer = vec![0.0f32; n];

    for (c_idx, clade) in pack.clades.iter().enumerate() {
        let base = c_idx * n;
        for i in 0..n {
            let b = clade_bio[base + i];
            if b <= 1e-5 {
                continue;
            }
            match (clade.domain, clade.habitat) {
                (Domain::Producer, Habitat::Ocean) => ocean_prod[i] += b,
                (Domain::Producer, _) => land_prod[i] += b,
                (Domain::Grazer, Habitat::Land | Habitat::Coastal) => land_grazer[i] += b,
                _ => {}
            }
        }
    }

    // Update each clade
    for (c_idx, clade) in pack.clades.iter().enumerate() {
        let base = c_idx * n;
        let ancestor_base = clade.evolves_from.map(|a| a * n);

        for i in 0..n {
            let is_ocean = elevation[i] <= sea_level;
            let habitat_ok = match clade.habitat {
                Habitat::Ocean => is_ocean,
                Habitat::Land => !is_ocean,
                Habitat::Coastal => {
                    if !is_ocean {
                        moisture[i] > 0.30
                    } else {
                        (sea_level - elevation[i]) < 0.14
                    }
                }
            };

            let mut cur = clade_bio[base + i];
            if !habitat_ok {
                clade_scratch[base + i] = cur * 0.5;
                continue;
            }

            // Local temperature (in Daisyworld, each daisy warms/cools its immediate microclimate!)
            let local_t = if is_daisyworld {
                if let Some(a_clade) = clade.albedo {
                    // Classic Lovelock local microclimate offset: T_local = T_cell + q * (albedo_cell - albedo_daisy)
                    let mean_a = 0.50;
                    temp_c[i] + 22.0 * (mean_a - a_clade)
                } else {
                    temp_c[i]
                }
            } else {
                temp_c[i]
            };

            // Gaussian temperature suitability
            let dt = (local_t - clade.temp_opt_c) / clade.temp_sigma_c.max(1.0);
            let t_suit = (-0.5 * dt * dt).exp();

            // Moisture, gas, ice, radiation, and pollution suitability
            let m_suit = if is_ocean || is_daisyworld || clade.moisture_min <= 0.0 {
                1.0
            } else {
                ((moisture[i] - clade.moisture_min * 0.5) / (clade.moisture_min * 0.5 + 0.15))
                    .clamp(0.0, 1.0)
            };

            let o2_suit = if is_daisyworld {
                1.0
            } else if atmo.o2 < clade.o2_min {
                (atmo.o2 / clade.o2_min.max(1e-4)).powi(2).clamp(0.0, 1.0)
            } else if atmo.o2 > clade.o2_max {
                (1.0 - (atmo.o2 - clade.o2_max) * 4.0).clamp(0.0, 1.0)
            } else {
                1.0
            };

            let co2_suit = if is_daisyworld || clade.co2_min <= 0.0 {
                1.0
            } else {
                (atmo.co2 / (clade.co2_min + 0.02)).clamp(0.0, 1.0)
            };

            let ice_pen = if is_daisyworld { 1.0 } else { (1.0 - ice[i] * 0.85).max(0.05) };
            let rad_pen = (1.0 - (radiation[i] / clade.rad_tolerance.max(0.1)).powi(2)).clamp(0.0, 1.0);
            let tox_pen = (1.0 - local_pollution[i] * 0.75 - atmo.toxins * 0.35).clamp(0.05, 1.0);

            // Trophic food availability
            let food_suit = match (clade.domain, clade.habitat) {
                (Domain::Producer, _) => {
                    if is_ocean || is_daisyworld {
                        1.0
                    } else {
                        (0.35 + 0.65 * soil_fertility[i]).clamp(0.2, 1.0)
                    }
                }
                (Domain::Grazer, Habitat::Ocean) => (ocean_prod[i] * 2.2).clamp(0.0, 1.0),
                (Domain::Grazer, _) => (land_prod[i] * 2.0).clamp(0.0, 1.0),
                (Domain::Predator, _) => ((land_prod[i] * 0.5 + land_grazer[i] * 1.8)).clamp(0.0, 1.0),
            };

            // Urban deforestation / habitat loss from civilization
            let urban_pen = if is_ocean || is_daisyworld {
                1.0
            } else {
                (1.0 - pop_density[i] * 0.82).clamp(0.08, 1.0)
            };

            let suit = t_suit * m_suit * o2_suit * co2_suit * ice_pen * rad_pen * tox_pen * food_suit * urban_pen;

            // Spatial dispersal from hexagonal neighbors
            let nbs = grid.neighbors(i);
            let mut nb_sum = 0.0f32;
            for &nb in nbs {
                nb_sum += clade_bio[base + nb];
            }
            let nb_avg = nb_sum / (nbs.len().max(1) as f32);

            // Speciation / evolutionary emergence from ancestor clade
            if cur < 0.005 && suit > params.speciation_min_suit {
                if let Some(anc_base) = ancestor_base {
                    let mut anc = clade_bio[anc_base + i];
                    for &nb in nbs {
                        anc = anc.max(clade_bio[anc_base + nb]);
                    }
                    if anc > params.speciation_min_ancestor
                        && rng.next_f32() < params.speciation_rate * evo_rate * suit
                    {
                        cur = 0.08;
                    }
                }
            }

            // Logistic growth + competition for space
            let space_used = if is_daisyworld {
                (clade_bio[i] + clade_bio[n + i]).min(1.0)
            } else if clade.domain == Domain::Producer {
                if is_ocean {
                    ocean_prod[i].min(1.0)
                } else {
                    land_prod[i].min(1.0)
                }
            } else {
                cur.min(1.0)
            };

            let death_rate = if is_daisyworld { 0.06 } else { params.bio_death_rate };
            let dt_bio = if is_daisyworld { 1.0 } else { evo_rate.clamp(0.25, 2.0) };
            let net_rate = clade.growth_rate * suit * (1.0 - space_used).max(0.0) - death_rate;
            let next_b = (cur + cur * net_rate * dt_bio + (nb_avg - cur) * clade.dispersal * 0.25 * dt_bio)
                .clamp(0.0, 1.0);
            let next_b = if next_b < 0.0005 { 0.0 } else { next_b };
            clade_scratch[base + i] = next_b;

            // Planetary feedbacks (area-weighted)
            if next_b > 0.001 {
                let w = grid.cell_area(i) / grid.total_area;
                clade_totals[c_idx] += next_b * w;
                d_o2 += next_b * clade.o2_flux * w * evo_rate.clamp(0.5, 2.0);
                d_co2 += next_b * clade.co2_flux * w * evo_rate.clamp(0.5, 2.0);
                d_ch4 += next_b * clade.ch4_flux * w;

                // Fossil carbon burial & soil building
                if clade.carbon_burial > 0.0 {
                    fossil_carbon[i] = (fossil_carbon[i] + next_b * clade.carbon_burial * evo_rate).min(2.5);
                }
                if !is_ocean && clade.domain == Domain::Producer {
                    soil_fertility[i] = (soil_fertility[i] + next_b * 0.003).min(1.0);
                }

                // Sapience spark check
                if allow_sapience
                    && !has_sapience
                    && sapient_spark_cell.is_none()
                    && clade.sapience_potential > 0.25
                    && next_b > params.sapience_min_biomass
                    && !is_ocean
                    && pop_density[i] == 0.0
                    && rng.next_f32() < params.sapience_rate * clade.sapience_potential * evo_rate
                {
                    sapient_spark_cell = Some((i, c_idx));
                }
            }
        }
    }

    clade_bio.copy_from_slice(clade_scratch);

    // Recompute flora_cover, flora_albedo, and dominant_clade per cell
    for i in 0..n {
        let mut f_cov = 0.0f32;
        let mut a_num = 0.0f32;
        let mut a_den = 0.0f32;
        let mut best_c = 255u8;
        let mut best_b = 0.015f32;

        for (c_idx, clade) in pack.clades.iter().enumerate() {
            let b = clade_bio[c_idx * n + i];
            if b > best_b {
                best_b = b;
                best_c = c_idx as u8;
            }
            if clade.domain == Domain::Producer {
                f_cov += b;
                if let Some(alb) = clade.albedo {
                    a_num += b * alb;
                    a_den += b;
                }
            }
        }
        flora_cover[i] = f_cov.clamp(0.0, 1.0);
        flora_albedo[i] = if a_den > 0.001 { a_num / a_den } else { -1.0 };
        dominant_clade[i] = best_c;
    }

    // Apply biological atmospheric gas fluxes (with ocean-carbonate & wildfire O2/CO2 buffering)
    if !is_daisyworld {
        let wildfire = (atmo.o2 - params.o2_wildfire_threshold).max(0.0) * 0.055;
        atmo.o2 = (atmo.o2 + d_o2 * params.o2_flux_scale - atmo.o2 * params.o2_passive_decay - wildfire)
            .clamp(0.0, 0.34);
        // Ocean-carbonate buffer prevents photosynthesis from stripping CO2 into a permanent snowball
        let ocean_buffer = (0.30 - atmo.co2) * 0.008;
        atmo.co2 = (atmo.co2 + d_co2 * params.co2_bio_drawdown_scale + wildfire * 0.16 + ocean_buffer)
            .clamp(0.16, 2.5);
        atmo.ch4 = (atmo.ch4 + d_ch4).clamp(0.0, 1.0);
    }

    let total_biomass: f32 = clade_totals.iter().sum();
    // Threshold 0.0012 accounts for habitat-restricted clades (e.g. coastal amphibians on ~6% of globe)
    let active_clades = clade_totals.iter().filter(|&&v| v > 0.0012).count();
    let biodiversity_index = if num_clades > 0 {
        (active_clades as f32) / (num_clades as f32)
    } else {
        0.0
    };

    BiosphereStepOutput {
        sapient_spark_cell,
        total_biomass,
        biodiversity_index,
        clade_totals,
    }
}
