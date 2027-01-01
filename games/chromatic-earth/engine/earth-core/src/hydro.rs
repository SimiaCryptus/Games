use crate::grid::{GridTopology, HexSphereGrid};

/// Layer 1 Hydrology: Hexagonal D6 steepest-descent river routing, hydraulic erosion, and alluvial fertility.
#[allow(clippy::too_many_arguments)]
pub fn step_hydrology(
    grid: &HexSphereGrid,
    elevation: &mut [f32],
    water_depth: &mut [f32],
    river_flux: &mut [f32],
    flux_scratch: &mut [f32],
    soil_fertility: &mut [f32],
    moisture: &[f32],
    ice: &[f32],
    sea_level: f32,
    erosion_rate: f32,
) {
    let n = grid.len();
    flux_scratch.fill(0.0);

    // 1. Update ocean depth & route runoff one steepest-descent hop per tick
    for i in 0..n {
        let h = elevation[i];
        if h <= sea_level {
            water_depth[i] = sea_level - h;
            river_flux[i] = 0.0;
            continue;
        }
        water_depth[i] = 0.0;

        // Local runoff from liquid precipitation (frozen cells lock water in glaciers)
        let runoff = moisture[i] * (1.0 - ice[i] * 0.85) * 0.12;
        let flow = (river_flux[i] * 0.72 + runoff).min(2.5);

        let mut best_nb = i;
        let mut best_h = h;
        for &nb in grid.neighbors(i) {
            if elevation[nb] < best_h {
                best_h = elevation[nb];
                best_nb = nb;
            }
        }

        if best_nb != i {
            flux_scratch[best_nb] += flow;
            // Mild hydraulic erosion on steep rivers + alluvial deposition on lowlands
            let slope = h - best_h;
            let cut = (flow * slope * 0.008 * erosion_rate).min(0.004);
            elevation[i] = (elevation[i] - cut).clamp(-0.98, 0.98);
            if elevation[best_nb] > sea_level {
                soil_fertility[best_nb] = (soil_fertility[best_nb] + flow * 0.006).min(1.0);
            }
        } else {
            // Local inland basin / wetland
            flux_scratch[i] += flow * 0.5;
            soil_fertility[i] = (soil_fertility[i] + 0.004).min(1.0);
        }
    }

    for i in 0..n {
        if elevation[i] > sea_level {
            river_flux[i] = flux_scratch[i].min(2.5);
        } else {
            river_flux[i] = 0.0;
        }
    }
}
