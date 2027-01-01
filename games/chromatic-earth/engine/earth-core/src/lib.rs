pub mod biome;
pub mod biosphere;
pub mod civ;
pub mod climate;
pub mod geo;
pub mod grid;
pub mod hydro;
pub mod pack;
pub mod params;
pub mod render_pack;
pub mod rng;
pub mod scenarios;
pub mod worldgen;

use crate::biome::Biome;
use crate::climate::Atmosphere;
use crate::grid::{GridTopology, HexSphereGrid};
use crate::pack::{BiospherePack, MAX_CLADES};
use crate::params::SimParams;
use crate::rng::Rng;
use crate::worldgen::Plate;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ScenarioId {
    LivingEarth,
    Daisyworld,
    CambrianBloom,
    AnthropoceneBrink,
    SnowballEarth,
    RedFrontier,
}

impl ScenarioId {
    pub fn from_str_id(s: &str) -> Self {
        match s {
            "daisyworld" => Self::Daisyworld,
            "cambrian-bloom" => Self::CambrianBloom,
            "anthropocene-brink" => Self::AnthropoceneBrink,
            "snowball-earth" => Self::SnowballEarth,
            "red-frontier" => Self::RedFrontier,
            _ => Self::LivingEarth,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::LivingEarth => "living-earth",
            Self::Daisyworld => "daisyworld",
            Self::CambrianBloom => "cambrian-bloom",
            Self::AnthropoceneBrink => "anthropocene-brink",
            Self::SnowballEarth => "snowball-earth",
            Self::RedFrontier => "red-frontier",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TimeScale {
    Eon,
    Geologic,
    Evolutionary,
    Civilized,
}

impl TimeScale {
    pub fn from_str_id(s: &str) -> Self {
        match s {
            "eon" | "deep" => Self::Eon,
            "geologic" => Self::Geologic,
            "civilized" => Self::Civilized,
            _ => Self::Evolutionary,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Eon => "eon",
            Self::Geologic => "geologic",
            Self::Evolutionary => "evolutionary",
            Self::Civilized => "civilized",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum OverlayKind {
    Biome,
    Elevation,
    Temperature,
    Moisture,
    Biosphere,
    Civilization,
}

impl OverlayKind {
    pub fn from_str_id(s: &str) -> Self {
        match s {
            "elevation" => Self::Elevation,
            "temp" => Self::Temperature,
            "moisture" => Self::Moisture,
            "biosphere" => Self::Biosphere,
            "civ" => Self::Civilization,
            _ => Self::Biome,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ToolKind {
    Inspect,
    RaiseLand,
    LowerLand,
    Volcano,
    Asteroid,
    InjectCo2,
    ScrubCo2,
    SeedRain,
    FreezeIce,
    Sunshade,
    SeedLife,
    Mutate,
    Monolith,
    Plague,
}

impl ToolKind {
    pub fn from_str_id(s: &str) -> Self {
        match s {
            "raise" => Self::RaiseLand,
            "lower" => Self::LowerLand,
            "volcano" => Self::Volcano,
            "asteroid" => Self::Asteroid,
            "co2-up" => Self::InjectCo2,
            "co2-down" => Self::ScrubCo2,
            "rain" => Self::SeedRain,
            "freeze" => Self::FreezeIce,
            "sunshade" => Self::Sunshade,
            "seed-life" => Self::SeedLife,
            "mutate" => Self::Mutate,
            "monolith" => Self::Monolith,
            "plague" => Self::Plague,
            _ => Self::Inspect,
        }
    }
}

#[derive(Clone, Copy, Debug)]
pub struct DifficultyParams {
    pub climate_sensitivity: f32,
    pub consumption_mult: f32,
    pub war_mult: f32,
    pub disaster_mult: f32,
    pub allow_nukes: bool,
}

impl Default for DifficultyParams {
    fn default() -> Self {
        Self {
            climate_sensitivity: 1.0,
            consumption_mult: 1.0,
            war_mult: 1.0,
            disaster_mult: 1.0,
            allow_nukes: true,
        }
    }
}

#[derive(Clone, Debug)]
pub struct TelemetryFrame {
    pub tick: u64,
    pub year_myr: f32,
    pub time_scale: &'static str,
    pub scenario: &'static str,
    pub mean_temp_c: f32,
    pub sea_level: f32,
    pub co2: f32,
    pub o2: f32,
    pub ch4: f32,
    pub aerosols: f32,
    pub toxins: f32,
    pub solar_lum: f32,
    pub ice_fraction: f32,
    pub total_biomass: f32,
    pub biodiversity: f32,
    pub pop_millions: f32,
    pub peak_pop_millions: f32,
    pub max_tech_tier: u8,
    pub mean_stress: f32,
    pub active_wars: u32,
    pub nuke_count_total: u32,
    pub fossil_remaining: f32,
    pub civ_phase: &'static str,
    pub clade_totals: Vec<f32>,
    pub new_milestone: Option<String>,
}

pub struct World {
    pub grid: HexSphereGrid,
    pub seed: u64,
    pub rng: Rng,
    pub scenario: ScenarioId,
    pub time_scale: TimeScale,
    pub auto_scale: bool,
    pub difficulty: DifficultyParams,
    pub params: SimParams,
    pub pack: BiospherePack,
    pub atmo: Atmosphere,

    pub tick: u64,
    pub year_myr: f32,
    pub sea_level: f32,

    // Layer 1: Geosphere & Hydrosphere
    pub plates: Vec<Plate>,
    pub plate_id: Vec<u8>,
    pub elevation: Vec<f32>,
    pub elev_scratch: Vec<f32>,
    pub volcanism: Vec<f32>,
    pub water_depth: Vec<f32>,
    pub river_flux: Vec<f32>,
    pub flux_scratch: Vec<f32>,
    pub soil_fertility: Vec<f32>,
    pub fossil_carbon: Vec<f32>,

    // Layer 2: Climate & Biomes
    pub temp_c: Vec<f32>,
    pub temp_scratch: Vec<f32>,
    pub moisture: Vec<f32>,
    pub moist_scratch: Vec<f32>,
    pub ice: Vec<f32>,
    pub albedo: Vec<f32>,
    pub wind_x: Vec<f32>,
    pub wind_y: Vec<f32>,
    pub biome: Vec<u8>,

    // Layer 3: Biosphere
    pub clade_bio: Vec<f32>,
    pub clade_scratch: Vec<f32>,
    pub flora_cover: Vec<f32>,
    pub flora_albedo: Vec<f32>,
    pub dominant_clade: Vec<u8>,

    // Layer 3: Antagonistic Intelligent Life
    pub faction_id: Vec<u8>,
    pub pop_density: Vec<f32>,
    pub pop_scratch: Vec<f32>,
    pub tech_tier: Vec<u8>,
    pub scarcity_stress: Vec<f32>,
    pub war_intensity: Vec<f32>,
    pub local_pollution: Vec<f32>,
    pub radiation: Vec<f32>,

    // Narrative & Tracking
    pub peak_pop_millions: f32,
    pub civ_ever_emerged: bool,
    pub civ_collapsed: bool,
    pub nuke_count_total: u32,
    pub milestones: Vec<String>,
    pub last_telemetry: TelemetryFrame,
}

impl World {
    pub fn new(grid_preset: &str, scenario: ScenarioId, seed: u64) -> Self {
        Self::with_params(grid_preset, scenario, seed, SimParams::calibrated_v1())
    }

    pub fn with_params(
        grid_preset: &str,
        scenario: ScenarioId,
        seed: u64,
        params: SimParams,
    ) -> Self {
        let grid = scenarios::ensure_grid_size(grid_preset);
        let n = grid.len();
        let gen = worldgen::generate_planet(&grid, seed, 0.36, 1.0);
        let pack = BiospherePack::earth_historical();

        let mut world = Self {
            grid,
            seed,
            rng: Rng::from_seed(seed ^ 0xA5A5_5A5A),
            scenario,
            time_scale: TimeScale::Evolutionary,
            auto_scale: true,
            difficulty: DifficultyParams::default(),
            params,
            pack,
            atmo: Atmosphere::default(),
            tick: 0,
            year_myr: 0.0,
            sea_level: 0.0,
            plates: gen.plates,
            plate_id: gen.plate_id,
            elevation: gen.elevation,
            elev_scratch: vec![0.0; n],
            volcanism: gen.volcanism,
            water_depth: vec![0.0; n],
            river_flux: vec![0.0; n],
            flux_scratch: vec![0.0; n],
            soil_fertility: gen.soil_fertility,
            fossil_carbon: gen.fossil_carbon,
            temp_c: vec![14.0; n],
            temp_scratch: vec![14.0; n],
            moisture: vec![0.45; n],
            moist_scratch: vec![0.45; n],
            ice: vec![0.0; n],
            albedo: vec![0.25; n],
            wind_x: vec![0.0; n],
            wind_y: vec![0.0; n],
            biome: vec![0; n],
            clade_bio: vec![0.0; MAX_CLADES * n],
            clade_scratch: vec![0.0; MAX_CLADES * n],
            flora_cover: vec![0.0; n],
            flora_albedo: vec![-1.0; n],
            dominant_clade: vec![255; n],
            faction_id: vec![0; n],
            pop_density: vec![0.0; n],
            pop_scratch: vec![0.0; n],
            tech_tier: vec![0; n],
            scarcity_stress: vec![0.0; n],
            war_intensity: vec![0.0; n],
            local_pollution: vec![0.0; n],
            radiation: vec![0.0; n],
            peak_pop_millions: 0.0,
            civ_ever_emerged: false,
            civ_collapsed: false,
            nuke_count_total: 0,
            milestones: Vec::new(),
            last_telemetry: TelemetryFrame {
                tick: 0,
                year_myr: 0.0,
                time_scale: "evolutionary",
                scenario: scenario.as_str(),
                mean_temp_c: 14.0,
                sea_level: 0.0,
                co2: 0.30,
                o2: 0.02,
                ch4: 0.08,
                aerosols: 0.02,
                toxins: 0.0,
                solar_lum: 1.0,
                ice_fraction: 0.0,
                total_biomass: 0.0,
                biodiversity: 0.0,
                pop_millions: 0.0,
                peak_pop_millions: 0.0,
                max_tech_tier: 0,
                mean_stress: 0.0,
                active_wars: 0,
                nuke_count_total: 0,
                fossil_remaining: 0.0,
                civ_phase: "pre-sapient",
                clade_totals: Vec::new(),
                new_milestone: None,
            },
        };

        scenarios::apply_scenario(&mut world, scenario);
        world
    }

    pub fn resize_clade_buffers(&mut self) {
        let len = self.pack.clades.len().max(1) * self.grid.len();
        self.clade_bio = vec![0.0; len];
        self.clade_scratch = vec![0.0; len];
        self.flora_cover.fill(0.0);
        self.flora_albedo.fill(-1.0);
        self.dominant_clade.fill(255);
    }

    pub fn seed_ocean_microbes(&mut self, density: f32) {
        let n = self.grid.len();
        for i in 0..n {
            if self.elevation[i] <= self.sea_level {
                self.clade_bio[i] = density * 0.7; // Archaea
                if self.pack.clades.len() > 1 && (i % 3 == 0) {
                    self.clade_bio[n + i] = density * 0.5; // Cyanobacteria
                }
            }
        }
    }

    pub fn populate_mature_biosphere(&mut self) {
        let n = self.grid.len();
        for i in 0..n {
            if self.elevation[i] <= self.sea_level {
                self.clade_bio[n + i] = 0.25;
                self.clade_bio[2 * n + i] = 0.45;
                self.clade_bio[3 * n + i] = 0.30;
            } else {
                let lat = self.grid.lat_rad(i).abs().to_degrees();
                if lat < 65.0 {
                    self.clade_bio[4 * n + i] = 0.20;
                    self.clade_bio[5 * n + i] = 0.55;
                    self.clade_bio[6 * n + i] = 0.30;
                    self.clade_bio[8 * n + i] = 0.18;
                    self.clade_bio[9 * n + i] = 0.22;
                    self.clade_bio[10 * n + i] = 0.26;
                }
            }
        }
    }

    pub fn warm_start_climate(&mut self) {
        let is_daisy = self.scenario == ScenarioId::Daisyworld;
        for _ in 0..14 {
            climate::step_climate(
                &self.grid,
                &self.params,
                &mut self.atmo,
                &self.elevation,
                self.sea_level,
                &mut self.temp_c,
                &mut self.temp_scratch,
                &mut self.moisture,
                &mut self.moist_scratch,
                &mut self.ice,
                &mut self.albedo,
                &mut self.wind_x,
                &mut self.wind_y,
                &self.flora_albedo,
                &self.flora_cover,
                &self.pop_density,
                &self.local_pollution,
                &self.radiation,
                &self.river_flux,
                &mut self.biome,
                self.difficulty.climate_sensitivity,
                is_daisy,
            );
        }
        self.last_telemetry = self.compute_telemetry(0.0, 0.0, Vec::new(), 0.0, 0, 0.0, 0, 0.0, None);
    }

    pub fn step(&mut self) -> &TelemetryFrame {
        self.tick += 1;
        let is_daisy = self.scenario == ScenarioId::Daisyworld;

        // Time-scale multipliers
        let (geo_rate, evo_rate, civ_rate, d_myr) = match self.time_scale {
            TimeScale::Eon => (2.2, 2.0, 1.5, 2.0),
            TimeScale::Geologic => (1.0, 0.5, 0.2, 0.25),
            TimeScale::Evolutionary => (0.18, 1.25, 0.45, 0.01),
            TimeScale::Civilized => (0.04, 0.45, 1.15, 0.00001),
        };
        self.year_myr += d_myr;

        // Slowly brighten star in Daisyworld (Lovelock solar luminosity ramp!)
        if is_daisy {
            self.atmo.solar_lum = (self.atmo.solar_lum + 0.00022).min(1.42);
        } else if self.scenario == ScenarioId::LivingEarth {
            self.atmo.solar_lum = (self.atmo.solar_lum + 0.000004).min(1.04);
        }

        // 1. Layer 1: Geosphere & Hydrology
        if !is_daisy {
            let g_out = geo::step_geosphere(
                &self.grid,
                &self.params,
                &self.plates,
                &self.plate_id,
                &mut self.elevation,
                &mut self.elev_scratch,
                &mut self.volcanism,
                &mut self.soil_fertility,
                &self.temp_c,
                &self.moisture,
                &self.ice,
                &mut self.sea_level,
                geo_rate,
                self.difficulty.disaster_mult,
                &mut self.rng,
            );
            self.atmo.co2 = (self.atmo.co2 + g_out.co2_outgassed - g_out.co2_weathered).clamp(0.02, 2.5);
            self.atmo.aerosols = (self.atmo.aerosols + g_out.aerosols_injected).clamp(0.01, 0.95);

            hydro::step_hydrology(
                &self.grid,
                &mut self.elevation,
                &mut self.water_depth,
                &mut self.river_flux,
                &mut self.flux_scratch,
                &mut self.soil_fertility,
                &self.moisture,
                &self.ice,
                self.sea_level,
                geo_rate,
            );
        }

        // 2. Layer 2: Climate & Biomes
        climate::step_climate(
            &self.grid,
            &self.params,
            &mut self.atmo,
            &self.elevation,
            self.sea_level,
            &mut self.temp_c,
            &mut self.temp_scratch,
            &mut self.moisture,
            &mut self.moist_scratch,
            &mut self.ice,
            &mut self.albedo,
            &mut self.wind_x,
            &mut self.wind_y,
            &self.flora_albedo,
            &self.flora_cover,
            &self.pop_density,
            &self.local_pollution,
            &self.radiation,
            &self.river_flux,
            &mut self.biome,
            self.difficulty.climate_sensitivity,
            is_daisy,
        );

        // 3. Layer 3a: Biosphere
        let b_out = biosphere::step_biosphere(
            &self.grid,
            &self.params,
            &self.pack,
            &mut self.atmo,
            &self.elevation,
            self.sea_level,
            &self.temp_c,
            &self.moisture,
            &self.ice,
            &mut self.soil_fertility,
            &mut self.fossil_carbon,
            &self.local_pollution,
            &self.radiation,
            &self.pop_density,
            &mut self.clade_bio,
            &mut self.clade_scratch,
            &mut self.flora_cover,
            &mut self.flora_albedo,
            &mut self.dominant_clade,
            evo_rate,
            !is_daisy,
            self.civ_ever_emerged,
            is_daisy,
            &mut self.rng,
        );

        let mut new_milestone: Option<String> = None;

        // Great Oxidation milestone
        if !is_daisy
            && self.atmo.o2 > 0.14
            && !self.milestones.iter().any(|m| m.starts_with("Great Oxidation"))
        {
            let msg = "Great Oxidation Event — photosynthetic life oxygenated the skies!".to_string();
            self.milestones.push(msg.clone());
            new_milestone = Some(msg);
        }

        // Sapient emergence!
        if let Some((cell, clade_id)) = b_out.sapient_spark_cell {
            self.spark_civilization_at(cell);
            let cname = self
                .pack
                .clades
                .get(clade_id)
                .map(|c| c.name)
                .unwrap_or("fauna");
            let msg = format!("Sapience Emerged — intelligent {cname} lit the first hearths!");
            self.milestones.push(msg.clone());
            new_milestone = Some(msg);
            if self.auto_scale {
                self.time_scale = TimeScale::Civilized;
            }
        }

        // 4. Layer 3b: Antagonistic Intelligent Life
        let c_out = if is_daisy {
            civ::CivStepOutput {
                total_pop_millions: 0.0,
                max_tech_tier: 0,
                mean_stress: 0.0,
                active_war_cells: 0,
                nuke_detonations: 0,
                co2_emitted: 0.0,
                fossil_remaining: 0.0,
            }
        } else {
            civ::step_civilization(
                &self.grid,
                &self.params,
                &mut self.atmo,
                &self.elevation,
                self.sea_level,
                &self.temp_c,
                &self.moisture,
                &self.ice,
                &self.river_flux,
                &mut self.soil_fertility,
                &mut self.fossil_carbon,
                &self.flora_cover,
                &mut self.faction_id,
                &mut self.pop_density,
                &mut self.pop_scratch,
                &mut self.tech_tier,
                &mut self.scarcity_stress,
                &mut self.war_intensity,
                &mut self.local_pollution,
                &mut self.radiation,
                civ_rate,
                self.difficulty.consumption_mult,
                self.difficulty.war_mult,
                self.difficulty.allow_nukes,
                &mut self.rng,
            )
        };

        self.nuke_count_total += c_out.nuke_detonations;
        if c_out.total_pop_millions > self.peak_pop_millions {
            self.peak_pop_millions = c_out.total_pop_millions;
        }

        // Narrative milestones for Achievement -> Overshoot -> Collapse
        if c_out.max_tech_tier >= 4
            && !self.milestones.iter().any(|m| m.starts_with("Great Acceleration"))
        {
            let msg = "Great Acceleration — industrial cities tap ancient fossil carbon.".to_string();
            self.milestones.push(msg.clone());
            new_milestone = Some(msg);
        }
        if c_out.nuke_detonations > 0
            && !self.milestones.iter().any(|m| m.starts_with("Nuclear Escalation"))
        {
            let msg = "Nuclear Escalation — desperate resource wars darken the stratosphere!".to_string();
            self.milestones.push(msg.clone());
            new_milestone = Some(msg);
        }
        if self.peak_pop_millions > 150.0
            && c_out.total_pop_millions < self.peak_pop_millions * 0.40
            && !self.civ_collapsed
        {
            self.civ_collapsed = true;
            let msg = "Ecological Collapse — overshoot and warfare shattered civilization.".to_string();
            self.milestones.push(msg.clone());
            new_milestone = Some(msg);
        }

        self.last_telemetry = self.compute_telemetry(
            b_out.total_biomass,
            b_out.biodiversity_index,
            b_out.clade_totals,
            c_out.total_pop_millions,
            c_out.max_tech_tier,
            c_out.mean_stress,
            c_out.active_war_cells,
            c_out.fossil_remaining,
            new_milestone,
        );
        &self.last_telemetry
    }

    pub fn spark_civilization_at(&mut self, idx: usize) {
        if idx >= self.grid.len() || self.elevation[idx] <= self.sea_level {
            return;
        }
        self.civ_ever_emerged = true;
        let fac = (self.rng.range_usize(6) as u8) + 1;
        self.faction_id[idx] = fac;
        self.pop_density[idx] = self.pop_density[idx].max(0.22);
        self.tech_tier[idx] = self.tech_tier[idx].max(1);
        for &nb in self.grid.neighbors(idx) {
            if self.elevation[nb] > self.sea_level && self.faction_id[nb] == 0 {
                self.faction_id[nb] = fac;
                self.pop_density[nb] = 0.10;
                self.tech_tier[nb] = 1;
            }
        }
    }

    /// Apply a player terraforming / biotic / disaster tool at hex `cell_id` with BFS ring radius.
    pub fn apply_tool_cell(&mut self, cell_id: usize, tool: ToolKind, radius: i32) {
        if cell_id >= self.grid.len() {
            return;
        }
        let r = radius.clamp(1, 12) as usize;
        let n = self.grid.len();

        match tool {
            ToolKind::Inspect => return,
            ToolKind::InjectCo2 => {
                self.atmo.co2 = (self.atmo.co2 + 0.08).min(2.4);
                return;
            }
            ToolKind::ScrubCo2 => {
                self.atmo.co2 = (self.atmo.co2 - 0.08).max(0.03);
                self.atmo.toxins = (self.atmo.toxins - 0.04).max(0.0);
                return;
            }
            ToolKind::Sunshade => {
                self.atmo.sunshade = (self.atmo.sunshade + 0.06).min(0.32);
                return;
            }
            _ => {}
        }

        let disk = self.grid.bfs_disk(cell_id, r);
        for (idx, dist) in disk {
            let falloff = 1.0 - (dist as f32) / ((r as f32) + 0.8);
            match tool {
                ToolKind::RaiseLand => {
                    self.elevation[idx] = (self.elevation[idx] + 0.12 * falloff).clamp(-0.98, 0.98);
                }
                ToolKind::LowerLand => {
                    self.elevation[idx] = (self.elevation[idx] - 0.12 * falloff).clamp(-0.98, 0.98);
                }
                ToolKind::Volcano => {
                    self.elevation[idx] = (self.elevation[idx] + 0.16 * falloff).clamp(-0.98, 0.98);
                    self.volcanism[idx] = (self.volcanism[idx] + 0.8 * falloff).min(1.0);
                    self.soil_fertility[idx] = (self.soil_fertility[idx] + 0.35 * falloff).min(1.0);
                    if dist == 0 {
                        self.atmo.co2 = (self.atmo.co2 + 0.04).min(2.4);
                        self.atmo.aerosols = (self.atmo.aerosols + 0.06).min(0.95);
                    }
                }
                ToolKind::Asteroid => {
                    self.elevation[idx] = (self.elevation[idx] - 0.28 * falloff).clamp(-0.98, 0.98);
                    self.pop_density[idx] *= 0.05;
                    self.local_pollution[idx] = (self.local_pollution[idx] + 0.5 * falloff).min(1.0);
                    for c in 0..self.pack.clades.len() {
                        self.clade_bio[c * n + idx] *= 0.1;
                    }
                    if dist == 0 {
                        self.atmo.aerosols = (self.atmo.aerosols + 0.28).min(0.95);
                    }
                }
                ToolKind::SeedRain => {
                    self.moisture[idx] = (self.moisture[idx] + 0.35 * falloff).min(1.0);
                    self.local_pollution[idx] = (self.local_pollution[idx] - 0.2 * falloff).max(0.0);
                }
                ToolKind::FreezeIce => {
                    self.temp_c[idx] = (self.temp_c[idx] - 18.0 * falloff).max(-70.0);
                    self.ice[idx] = (self.ice[idx] + 0.55 * falloff).min(1.0);
                }
                ToolKind::SeedLife => {
                    if self.scenario == ScenarioId::Daisyworld {
                        self.clade_bio[idx] = (self.clade_bio[idx] + 0.35 * falloff).min(1.0);
                        self.clade_bio[n + idx] = (self.clade_bio[n + idx] + 0.35 * falloff).min(1.0);
                    } else if self.elevation[idx] <= self.sea_level {
                        self.clade_bio[n + idx] = (self.clade_bio[n + idx] + 0.4 * falloff).min(1.0);
                        if self.pack.clades.len() > 2 {
                            self.clade_bio[2 * n + idx] = (self.clade_bio[2 * n + idx] + 0.35 * falloff).min(1.0);
                        }
                    } else if self.pack.clades.len() > 5 {
                        self.soil_fertility[idx] = (self.soil_fertility[idx] + 0.25 * falloff).min(1.0);
                        self.clade_bio[5 * n + idx] = (self.clade_bio[5 * n + idx] + 0.45 * falloff).min(1.0);
                        self.local_pollution[idx] = (self.local_pollution[idx] - 0.25 * falloff).max(0.0);
                    }
                }
                ToolKind::Mutate => {
                    self.radiation[idx] = (self.radiation[idx] + 0.12 * falloff).min(0.45);
                    if self.elevation[idx] > self.sea_level && self.pack.clades.len() > 10 {
                        self.clade_bio[8 * n + idx] = (self.clade_bio[8 * n + idx] + 0.25 * falloff).min(1.0);
                        self.clade_bio[10 * n + idx] = (self.clade_bio[10 * n + idx] + 0.30 * falloff).min(1.0);
                    }
                }
                ToolKind::Monolith => {
                    if dist == 0 && self.elevation[idx] > self.sea_level && self.scenario != ScenarioId::Daisyworld {
                        self.spark_civilization_at(idx);
                        if self.auto_scale {
                            self.time_scale = TimeScale::Civilized;
                        }
                    }
                }
                ToolKind::Plague => {
                    self.pop_density[idx] *= 1.0 - 0.65 * falloff;
                }
                _ => {}
            }
        }
    }

    pub fn apply_tool(&mut self, x: usize, y: usize, tool: ToolKind, radius: i32) {
        let cell_id = self.grid.cell_from_map_xy(x, y);
        self.apply_tool_cell(cell_id, tool, radius);
    }

    #[allow(clippy::too_many_arguments)]
    fn compute_telemetry(
        &self,
        total_biomass: f32,
        biodiversity: f32,
        clade_totals: Vec<f32>,
        pop_millions: f32,
        max_tech_tier: u8,
        mean_stress: f32,
        active_wars: u32,
        fossil_remaining: f32,
        new_milestone: Option<String>,
    ) -> TelemetryFrame {
        let n = self.grid.len();
        let mut t_sum = 0.0f32;
        let mut ice_sum = 0.0f32;
        for i in 0..n {
            let w = self.grid.cell_area(i) / self.grid.total_area;
            t_sum += self.temp_c[i] * w;
            ice_sum += self.ice[i] * w;
        }

        let civ_phase = if !self.civ_ever_emerged {
            "pre-sapient"
        } else if self.civ_collapsed && pop_millions < self.peak_pop_millions * 0.45 {
            "collapse"
        } else if max_tech_tier >= 4 && mean_stress > 0.50 {
            "overshoot"
        } else if max_tech_tier >= 4 {
            "acceleration"
        } else {
            "achievement"
        };

        TelemetryFrame {
            tick: self.tick,
            year_myr: self.year_myr,
            time_scale: self.time_scale.as_str(),
            scenario: self.scenario.as_str(),
            mean_temp_c: t_sum,
            sea_level: self.sea_level,
            co2: self.atmo.co2,
            o2: self.atmo.o2,
            ch4: self.atmo.ch4,
            aerosols: self.atmo.aerosols,
            toxins: self.atmo.toxins,
            solar_lum: self.atmo.solar_lum,
            ice_fraction: ice_sum,
            total_biomass,
            biodiversity,
            pop_millions,
            peak_pop_millions: self.peak_pop_millions,
            max_tech_tier,
            mean_stress,
            active_wars,
            nuke_count_total: self.nuke_count_total,
            fossil_remaining,
            civ_phase,
            clade_totals,
            new_milestone,
        }
    }

    pub fn inspect_cell_id_json(&self, cell_id: usize) -> String {
        let i = cell_id.min(self.grid.len() - 1);
        let b_id = self.biome[i];
        let b_name = match b_id {
            0 => Biome::DeepOcean.name(),
            1 => Biome::ShallowSea.name(),
            2 => Biome::PolarIce.name(),
            3 => Biome::Tundra.name(),
            4 => Biome::BorealForest.name(),
            5 => Biome::TemperateForest.name(),
            6 => Biome::Grassland.name(),
            7 => Biome::Savanna.name(),
            8 => Biome::Rainforest.name(),
            9 => Biome::HotDesert.name(),
            10 => Biome::ColdDesert.name(),
            11 => Biome::Wetland.name(),
            12 => Biome::Alpine.name(),
            13 => Biome::IndustrialSprawl.name(),
            14 => Biome::BarrenWasteland.name(),
            _ => Biome::IrradiatedScar.name(),
        };
        let dom = self.dominant_clade[i] as usize;
        let dom_name = self.pack.clades.get(dom).map(|c| c.name).unwrap_or("None");
        let lat_deg = self.grid.lat_rad(i).to_degrees();
        let lon_deg = self.grid.lon_rad(i).to_degrees();
        let sides = self.grid.neighbors(i).len();
        format!(
            "{{\"cellId\":{},\"sides\":{},\"lat\":{:.1},\"lon\":{:.1},\"biome\":\"{}\",\"elevation\":{:.3},\"tempC\":{:.1},\"moisture\":{:.2},\"soil\":{:.2},\"fossil\":{:.2},\"clade\":\"{}\",\"faction\":{},\"pop\":{:.3},\"techTier\":{},\"stress\":{:.2},\"pollution\":{:.2},\"radiation\":{:.2},\"war\":{:.2}}}",
            i,
            sides,
            lat_deg,
            lon_deg,
            b_name,
            self.elevation[i],
            self.temp_c[i],
            self.moisture[i],
            self.soil_fertility[i],
            self.fossil_carbon[i],
            dom_name,
            self.faction_id[i],
            self.pop_density[i],
            self.tech_tier[i],
            self.scarcity_stress[i],
            self.local_pollution[i],
            self.radiation[i],
            self.war_intensity[i]
        )
    }

    pub fn inspect_cell_json(&self, x: usize, y: usize) -> String {
        let cid = self.grid.cell_from_map_xy(x, y);
        self.inspect_cell_id_json(cid)
    }

    pub fn telemetry_json(&self) -> String {
        let t = &self.last_telemetry;
        let ms = match &t.new_milestone {
            Some(m) => format!("\"{}\"", m.replace('"', "\\\"")),
            None => "null".to_string(),
        };
        let mut clades_str = String::from("[");
        for (idx, val) in t.clade_totals.iter().enumerate() {
            if idx > 0 {
                clades_str.push(',');
            }
            clades_str.push_str(&format!("{:.4}", val));
        }
        clades_str.push(']');

        format!(
            "{{\"tick\":{},\"yearMyr\":{:.5},\"cellCount\":{},\"mapWidth\":{},\"mapHeight\":{},\"timeScale\":\"{}\",\"scenario\":\"{}\",\"meanTempC\":{:.2},\"seaLevel\":{:.4},\"co2\":{:.4},\"o2\":{:.4},\"ch4\":{:.4},\"aerosols\":{:.4},\"toxins\":{:.4},\"solarLum\":{:.4},\"iceFraction\":{:.4},\"totalBiomass\":{:.4},\"biodiversity\":{:.4},\"popMillions\":{:.2},\"peakPopMillions\":{:.2},\"maxTechTier\":{},\"meanStress\":{:.3},\"activeWars\":{},\"nukeCount\":{},\"fossilRemaining\":{:.4},\"civPhase\":\"{}\",\"cladeTotals\":{},\"milestone\":{}}}",
            t.tick,
            t.year_myr,
            self.grid.len(),
            self.grid.map_w,
            self.grid.map_h,
            t.time_scale,
            t.scenario,
            t.mean_temp_c,
            t.sea_level,
            t.co2,
            t.o2,
            t.ch4,
            t.aerosols,
            t.toxins,
            t.solar_lum,
            t.ice_fraction,
            t.total_biomass,
            t.biodiversity,
            t.pop_millions,
            t.peak_pop_millions,
            t.max_tech_tier,
            t.mean_stress,
            t.active_wars,
            t.nuke_count_total,
            t.fossil_remaining,
            t.civ_phase,
            clades_str,
            ms
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn goldberg_hex_icosahedron_euler_invariants() {
        let g = HexSphereGrid::from_frequency(12);
        // N = 10 * f^2 + 2 = 1442 cells: exactly 12 pentagons + 1430 hexagons!
        assert_eq!(g.len(), 1442);
        let mut pents = 0usize;
        let mut hexes = 0usize;
        for i in 0..g.len() {
            match g.neighbors(i).len() {
                5 => pents += 1,
                6 => hexes += 1,
                d => panic!("Unexpected cell degree {}", d),
            }
        }
        assert_eq!(pents, 12);
        assert_eq!(hexes, 1430);
        // Verify spherical area uniformity (no polar singularity!)
        let min_a = g.area.iter().cloned().fold(f32::INFINITY, f32::min);
        let max_a = g.area.iter().cloned().fold(0.0f32, f32::max);
        assert!(max_a / min_a < 2.6, "Expected uniform Goldberg cell areas, ratio={:.2}", max_a / min_a);
    }

    #[test]
    fn daisyworld_homeostasis_outperforms_dead_planet() {
        let mut alive = World::new("compact", ScenarioId::Daisyworld, 42);
        let mut dead = World::new("compact", ScenarioId::Daisyworld, 42);
        dead.clade_bio.fill(0.0);

        let mut alive_min = 999.0f32;
        let mut alive_max = -999.0f32;
        let mut dead_min = 999.0f32;
        let mut dead_max = -999.0f32;

        for _ in 0..1800 {
            let ta = alive.step().mean_temp_c;
            let td = dead.step().mean_temp_c;
            if alive.tick > 150 {
                alive_min = alive_min.min(ta);
                alive_max = alive_max.max(ta);
                dead_min = dead_min.min(td);
                dead_max = dead_max.max(td);
            }
        }
        let alive_swing = alive_max - alive_min;
        let dead_swing = dead_max - dead_min;
        assert!(
            alive_swing < dead_swing * 0.65,
            "Expected Daisyworld homeostasis: alive_swing={:.2}C vs dead_swing={:.2}C",
            alive_swing,
            dead_swing
        );
    }

    #[test]
    fn living_earth_great_oxidation_emerges() {
        let mut w = World::new("compact", ScenarioId::LivingEarth, 101);
        for _ in 0..500 {
            w.step();
        }
        assert!(
            w.atmo.o2 > 0.10,
            "Expected cyanobacteria to oxygenate atmosphere, got O2={:.3}",
            w.atmo.o2
        );
        assert!(w.last_telemetry.mean_temp_c.is_finite());
    }

    #[test]
    fn anthropocene_overshoot_and_collapse_arc() {
        let mut w = World::new("compact", ScenarioId::AnthropoceneBrink, 42);
        let mut init_pop = 0.0f32;
        for step in 0..900 {
            let t = w.step();
            if step == 0 {
                init_pop = t.pop_millions;
            }
        }
        assert!(
            w.peak_pop_millions > init_pop * 1.4,
            "Expected industrial growth peak: peak={:.1}M vs init={:.1}M",
            w.peak_pop_millions,
            init_pop
        );
        assert!(
            w.atmo.co2 > 0.50 || w.nuke_count_total > 0 || w.last_telemetry.pop_millions < w.peak_pop_millions * 0.80,
            "Expected ecological stress/overshoot: co2={:.3}, nukes={}, pop={:.1}M, peak={:.1}M",
            w.atmo.co2,
            w.nuke_count_total,
            w.last_telemetry.pop_millions,
            w.peak_pop_millions
        );
    }

    #[test]
    fn larger_goldberg_grids_and_eon_timescale_invariants() {
        let g_ultra = HexSphereGrid::from_frequency(48);
        assert_eq!(g_ultra.len(), 23_042);
        let g_mega = HexSphereGrid::from_frequency(64);
        assert_eq!(g_mega.len(), 40_962);
        let pents = (0..g_mega.len()).filter(|&i| g_mega.neighbors(i).len() == 5).count();
        assert_eq!(pents, 12);

        let mut w = World::new("compact", ScenarioId::LivingEarth, 42);
        w.time_scale = TimeScale::Eon;
        for _ in 0..40 {
            w.step();
        }
        assert!(w.year_myr >= 79.0);
        assert!(w.last_telemetry.mean_temp_c.is_finite());
    }
}
