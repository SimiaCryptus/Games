use crate::grid::{GridTopology, HexSphereGrid};
use crate::params::SimParams;
use crate::rng::Rng;
use crate::worldgen::{cross, Plate};

pub struct GeoStepOutput {
    pub co2_outgassed: f32,
    pub co2_weathered: f32,
    pub aerosols_injected: f32,
    pub eruptions: u32,
}

/// Layer 1: Tectonic uplift, volcanism, thermal erosion, silicate weathering, and sea-level coupling.
#[allow(clippy::too_many_arguments)]
pub fn step_geosphere(
    grid: &HexSphereGrid,
    params: &SimParams,
    plates: &[Plate],
    plate_id: &[u8],
    elevation: &mut [f32],
    scratch: &mut [f32],
    volcanism: &mut [f32],
    soil_fertility: &mut [f32],
    temp_c: &[f32],
    moisture: &[f32],
    ice: &[f32],
    sea_level: &mut f32,
    geo_rate: f32,
    disaster_mult: f32,
    rng: &mut Rng,
) -> GeoStepOutput {
    let n = grid.len();
    let mut co2_outgassed = 0.0f32;
    let mut co2_weathered = 0.0f32;
    let mut aerosols_injected = 0.0f32;
    let mut eruptions = 0u32;

    // 1. Thermal slope diffusion + gentle tectonic uplift at plate boundaries
    scratch.copy_from_slice(elevation);
    let talus = 0.14;
    let diff_rate = (0.04 * geo_rate).min(0.18);

    for i in 0..n {
        let h = elevation[i];
        let p = plate_id[i] as usize;
        let mut dh = 0.0f32;

        for &nb in grid.neighbors(i) {
            let slope = h - elevation[nb];
            if slope.abs() > talus {
                dh -= slope.signum() * (slope.abs() - talus) * diff_rate;
            }
            let np = plate_id[nb] as usize;
            if np != p && geo_rate > 0.05 && p < plates.len() && np < plates.len() {
                let ui = grid.unit_vec(i);
                let un = grid.unit_vec(nb);
                let vi = cross(plates[p].euler_axis, ui, plates[p].angular_speed);
                let vn = cross(plates[np].euler_axis, un, plates[np].angular_speed);
                let conv = (vi[0] - vn[0]) * (un[0] - ui[0])
                    + (vi[1] - vn[1]) * (un[1] - ui[1])
                    + (vi[2] - vn[2]) * (un[2] - ui[2]);
                dh += conv * 0.008 * geo_rate;
            }
        }
        scratch[i] = (h + dh).clamp(-0.98, 0.98);
    }
    elevation.copy_from_slice(scratch);

    // 2. Volcanism outgassing + silicate weathering thermostat + sea-level ice volume
    let mut total_ice_area = 0.0f32;
    let mut mean_ocean_temp = 0.0f32;
    let mut ocean_area = 0.0f32;

    for i in 0..n {
        let area = grid.cell_area(i);
        let w = area / grid.total_area;
        let v = volcanism[i];
        if v > 0.15 {
            // Background volcanic CO2 outgassing
            co2_outgassed += v * w * params.volcanic_outgas_rate * geo_rate.max(0.2);

            // Stochastic volcanic eruption
            let erupt_p = v * 0.00018 * disaster_mult * geo_rate.max(0.25);
            if rng.next_f32() < erupt_p {
                eruptions += 1;
                elevation[i] = (elevation[i] + 0.04).clamp(-0.98, 0.98);
                co2_outgassed += 0.008;
                aerosols_injected += 0.035;
                soil_fertility[i] = (soil_fertility[i] + 0.25).clamp(0.0, 1.0);
            }
            // Slowly decay artificial volcanism spikes back toward tectonic baseline
            volcanism[i] = (v * 0.9992).max(0.0);
        }

        if elevation[i] > *sea_level {
            // Carbonate-silicate weathering: warm, wet exposed rock draws down CO2
            let t_factor = ((temp_c[i] - 10.0) / 22.0).clamp(-2.0, 2.5).exp();
            let rock_exp = (1.0 - ice[i]).max(0.0);
            co2_weathered +=
                w * rock_exp * moisture[i] * t_factor * params.silicate_weathering_rate * geo_rate.max(0.15);
            if ice[i] > 0.35 {
                total_ice_area += w * ice[i];
            }
        } else {
            mean_ocean_temp += temp_c[i] * w;
            ocean_area += w;
        }
    }

    // 3. Dynamic sea level: locked ice lowers sea level; warm oceans expand
    let avg_ocean_t = if ocean_area > 0.01 {
        mean_ocean_temp / ocean_area
    } else {
        15.0
    };
    let target_sea = (-0.18 * total_ice_area + 0.0012 * (avg_ocean_t - 15.0)).clamp(-0.18, 0.14);
    *sea_level += (target_sea - *sea_level) * 0.03;

    GeoStepOutput {
        co2_outgassed,
        co2_weathered,
        aerosols_injected,
        eruptions,
    }
}
