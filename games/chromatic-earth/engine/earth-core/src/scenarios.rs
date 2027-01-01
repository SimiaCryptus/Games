use crate::biome::Biome;
use crate::grid::{GridTopology, HexSphereGrid};
use crate::pack::BiospherePack;
use crate::{ScenarioId, TimeScale, World};

/// Initialize a World according to one of the 6 curated scenarios.
pub fn apply_scenario(world: &mut World, scenario: ScenarioId) {
    let n = world.grid.len();
    world.scenario = scenario;
    world.tick = 0;
    world.year_myr = 0.0;
    world.peak_pop_millions = 0.0;
    world.civ_ever_emerged = false;
    world.civ_collapsed = false;
    world.nuke_count_total = 0;
    world.milestones.clear();

    // Clear dynamic arrays
    world.ice.fill(0.0);
    world.river_flux.fill(0.0);
    world.faction_id.fill(0);
    world.pop_density.fill(0.0);
    world.tech_tier.fill(0);
    world.scarcity_stress.fill(0.0);
    world.war_intensity.fill(0.0);
    world.local_pollution.fill(0.0);
    world.radiation.fill(0.0);

    match scenario {
        ScenarioId::LivingEarth => {
            world.pack = BiospherePack::earth_historical();
            world.resize_clade_buffers();
            world.time_scale = TimeScale::Evolutionary;
            world.atmo.co2 = 0.42;
            world.atmo.o2 = 0.02;
            world.atmo.ch4 = 0.14;
            world.atmo.aerosols = 0.02;
            world.atmo.toxins = 0.0;
            world.atmo.solar_lum = 0.96;
            world.sea_level = 0.0;
            world.seed_ocean_microbes(0.45);
        }
        ScenarioId::Daisyworld => {
            world.pack = BiospherePack::daisyworld();
            world.resize_clade_buffers();
            world.time_scale = TimeScale::Evolutionary;
            // Flat temperate land planet orbiting a slowly brightening star
            for i in 0..n {
                world.elevation[i] = 0.14;
                world.water_depth[i] = 0.0;
                world.moisture[i] = 0.60;
                world.soil_fertility[i] = 0.85;
                world.volcanism[i] = 0.0;
                world.temp_c[i] = 16.0;
            }
            world.sea_level = -0.5;
            world.atmo.co2 = 0.25;
            world.atmo.o2 = 0.21;
            world.atmo.ch4 = 0.0;
            world.atmo.aerosols = 0.0;
            world.atmo.solar_lum = 0.72;
            // Seed balanced patches of Black (0) and White (1) daisies
            for i in 0..n {
                if (i % 7) == 0 {
                    world.clade_bio[i] = 0.35; // Black Daisy
                } else if (i % 7) == 3 {
                    world.clade_bio[n + i] = 0.35; // White Daisy
                }
            }
        }
        ScenarioId::CambrianBloom => {
            world.pack = BiospherePack::earth_historical();
            world.resize_clade_buffers();
            world.time_scale = TimeScale::Evolutionary;
            world.atmo.co2 = 0.36;
            world.atmo.o2 = 0.16;
            world.atmo.ch4 = 0.06;
            world.atmo.solar_lum = 1.00;
            world.sea_level = 0.04;
            world.seed_ocean_microbes(0.55);
            // Seed algae (2), fish (3), and early coastal ferns (4)
            for i in 0..n {
                if world.elevation[i] <= world.sea_level {
                    world.clade_bio[2 * n + i] = 0.45;
                    world.clade_bio[3 * n + i] = 0.25;
                } else if world.elevation[i] < world.sea_level + 0.14 {
                    world.clade_bio[4 * n + i] = 0.28;
                }
            }
        }
        ScenarioId::AnthropoceneBrink => {
            world.pack = BiospherePack::earth_historical();
            world.resize_clade_buffers();
            world.time_scale = TimeScale::Civilized;
            world.atmo.co2 = 0.38;
            world.atmo.o2 = 0.21;
            world.atmo.ch4 = 0.10;
            world.atmo.solar_lum = 1.00;
            world.sea_level = 0.0;
            // Mature biosphere + rich buried fossil carbon reserves
            world.populate_mature_biosphere();
            // Seed 6 rival Industrial/Atomic civilizations on fertile land (capped so they grow into overshoot!)
            let mut seeded = 0u8;
            let max_clusters = 6u8;
            for i in 0..n {
                let lat = world.grid.lat_rad(i).abs().to_degrees();
                if world.elevation[i] > world.sea_level + 0.03
                    && world.elevation[i] < 0.36
                    && lat < 52.0
                    && world.fossil_carbon[i] < 0.5
                {
                    world.fossil_carbon[i] = 0.70;
                }
            }
            let cluster_hops = if n >= 20_000 { 2 } else { 1 };
            let stride = ((n / 32).max(1) | 1) + 6;
            for step_i in (0..n).step_by(stride) {
                if seeded >= max_clusters {
                    break;
                }
                let lat = world.grid.lat_rad(step_i).abs().to_degrees();
                if world.elevation[step_i] > world.sea_level + 0.02
                    && world.elevation[step_i] < 0.34
                    && lat < 48.0
                    && world.faction_id[step_i] == 0
                {
                    seeded += 1;
                    for (cid, dist) in world.grid.bfs_disk(step_i, cluster_hops) {
                        if world.elevation[cid] > world.sea_level && world.faction_id[cid] == 0 {
                            world.faction_id[cid] = seeded;
                            world.pop_density[cid] = if dist == 0 { 0.34 } else { 0.22 };
                            world.tech_tier[cid] = 4;
                        }
                    }
                    world.civ_ever_emerged = true;
                }
            }
        }
        ScenarioId::SnowballEarth => {
            world.pack = BiospherePack::earth_historical();
            world.resize_clade_buffers();
            world.time_scale = TimeScale::Geologic;
            world.atmo.co2 = 0.08;
            world.atmo.o2 = 0.04;
            world.atmo.ch4 = 0.01;
            world.atmo.solar_lum = 0.90;
            world.sea_level = -0.10;
            for i in 0..n {
                world.temp_c[i] = -28.0;
                world.ice[i] = 0.95;
                world.biome[i] = Biome::PolarIce as u8;
            }
            world.seed_ocean_microbes(0.18);
        }
        ScenarioId::RedFrontier => {
            world.pack = BiospherePack::earth_historical();
            world.resize_clade_buffers();
            world.time_scale = TimeScale::Geologic;
            world.atmo.co2 = 0.06;
            world.atmo.o2 = 0.005;
            world.atmo.ch4 = 0.0;
            world.atmo.solar_lum = 0.86;
            world.sea_level = -0.26;
            for i in 0..n {
                world.temp_c[i] = -22.0 + 18.0 * world.grid.lat_rad(i).cos();
                world.moisture[i] = 0.06;
                world.ice[i] = if world.grid.lat_rad(i).abs().to_degrees() > 62.0 {
                    0.9
                } else {
                    0.0
                };
            }
        }
    }

    // Settle initial climate & biome classification smoothly
    world.warm_start_climate();
}

pub fn ensure_grid_size(preset: &str) -> HexSphereGrid {
    match preset {
        "compact" => HexSphereGrid::from_frequency(12),   // 1,442 hex/pent cells
        "high" => HexSphereGrid::from_frequency(36),      // 12,962 hex/pent cells
        "ultra" => HexSphereGrid::from_frequency(48),     // 23,042 hex/pent cells
        "mega" => HexSphereGrid::from_frequency(64),      // 40,962 hex/pent cells
        "colossal" => HexSphereGrid::from_frequency(80),  // 64,002 hex/pent cells
        _ => HexSphereGrid::from_frequency(24),           // 5,762 hex/pent cells
    }
}
