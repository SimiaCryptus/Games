use crate::biome::classify_biome;
use crate::grid::{GridTopology, HexSphereGrid};
use crate::params::SimParams;

#[derive(Clone, Debug)]
pub struct Atmosphere {
    pub co2: f32,       // Normalized greenhouse index: ~0.28 pre-industrial Earth, >0.80 severe warming
    pub o2: f32,        // Atmospheric fraction (0.0 .. 0.45; ~0.21 modern Earth)
    pub ch4: f32,       // Methane greenhouse index (0.0 .. 1.0)
    pub aerosols: f32,  // Stratospheric dust / volcanic ash / nuclear winter soot (0.0 .. 1.0)
    pub toxins: f32,    // Global industrial chemical burden (0.0 .. 1.0)
    pub solar_lum: f32, // Relative solar luminosity (1.0 = modern Sun)
    pub sunshade: f32,  // Player orbital sunshade dimming (0.0 .. 0.35)
}

impl Default for Atmosphere {
    fn default() -> Self {
        Self {
            co2: 0.30,
            o2: 0.02,
            ch4: 0.08,
            aerosols: 0.02,
            toxins: 0.0,
            solar_lum: 1.0,
            sunshade: 0.0,
        }
    }
}

/// Layer 2: Radiative energy balance, 3-cell prevailing winds, moisture advection,
/// orographic precipitation, ice-albedo feedback, and permafrost methane release.
#[allow(clippy::too_many_arguments)]
pub fn step_climate(
    grid: &HexSphereGrid,
    params: &SimParams,
    atmo: &mut Atmosphere,
    elevation: &[f32],
    sea_level: f32,
    temp_c: &mut [f32],
    temp_scratch: &mut [f32],
    moisture: &mut [f32],
    moist_scratch: &mut [f32],
    ice: &mut [f32],
    albedo: &mut [f32],
    wind_x: &mut [f32],
    wind_y: &mut [f32],
    flora_albedo_override: &[f32],
    flora_cover: &[f32],
    pop_density: &[f32],
    local_pollution: &[f32],
    radiation: &[f32],
    river_flux: &[f32],
    biome_out: &mut [u8],
    climate_sensitivity: f32,
    is_daisyworld: bool,
) {
    let n = grid.len();

    // Greenhouse forcing in deg C (logarithmic-like saturation + methane + water vapor amplification)
    let gh_base = if is_daisyworld {
        0.0
    } else {
        let co2_term = params.co2_greenhouse_gain * (1.0 + atmo.co2 * 3.8).ln();
        let ch4_term = params.ch4_greenhouse_gain * atmo.ch4.max(0.0).sqrt();
        (co2_term + ch4_term) * climate_sensitivity
    };

    // Stratospheric aerosol / nuclear winter dimming & orbital sunshade
    let solar_atten = (1.0 - atmo.aerosols * params.aerosol_dimming - atmo.sunshade).clamp(0.32, 1.0);
    let mut permafrost_ch4 = 0.0f32;

    // 1. Update wind field (3-cell Hadley/Ferrel/Polar circulation) & albedo
    for i in 0..n {
        let lat = grid.lat_rad(i);
        let abs_lat_deg = lat.abs().to_degrees();
        // Zonal wind: Trade winds (westward < 30), Westerlies (eastward 30..60), Polar easterlies (> 60)
        let u_wind = if abs_lat_deg < 30.0 {
            -0.75 * (abs_lat_deg / 30.0 * std::f32::consts::PI).sin().max(0.25)
        } else if abs_lat_deg < 60.0 {
            0.85 * (((abs_lat_deg - 30.0) / 30.0) * std::f32::consts::PI)
                .sin()
                .max(0.25)
        } else {
            -0.45
        };
        let v_wind = -0.22 * (lat * 3.0).sin();
        wind_x[i] = u_wind;
        wind_y[i] = v_wind;

        let b = classify_biome(
            elevation[i],
            sea_level,
            temp_c[i],
            moisture[i],
            ice[i],
            flora_cover[i],
            pop_density[i],
            local_pollution[i],
            radiation[i],
            river_flux[i],
        );
        biome_out[i] = b as u8;

        // Cell albedo blends base biome, ice sheet, and active flora (critical for Daisyworld!)
        let base_a = if is_daisyworld {
            0.50 // Neutral bare grey soil in Lovelock's Daisyworld
        } else {
            b.base_albedo()
        };
        let bio_a = flora_albedo_override[i];
        let cov = flora_cover[i].clamp(0.0, 1.0);
        let surface_a = if bio_a >= 0.0 {
            base_a * (1.0 - cov) + bio_a * cov
        } else {
            base_a
        };
        albedo[i] = if is_daisyworld {
            surface_a.clamp(0.10, 0.88)
        } else {
            (surface_a * (1.0 - ice[i]) + 0.78 * ice[i]).clamp(0.06, 0.85)
        };
    }

    // 2. Radiative equilibrium + lateral heat diffusion & advection
    for i in 0..n {
        let lat = grid.lat_rad(i);
        let insolation = if is_daisyworld {
            // Mild latitudinal gradient so daisies spread smoothly across the globe
            (0.84 + 0.24 * lat.cos()) * atmo.solar_lum * solar_atten
        } else {
            (0.30 + 0.88 * lat.cos().max(0.0).powf(1.25)) * atmo.solar_lum * solar_atten
        };

        let absorbed = (1.0 - albedo[i]) * insolation;
        let land_h = (elevation[i] - sea_level).max(0.0);
        let lapse = if is_daisyworld { 0.0 } else { land_h * params.lapse_rate_c };

        // Target radiative temperature (calibrated via SimParams)
        let t_eq = if is_daisyworld {
            -26.0 + absorbed * 98.0
        } else {
            params.radiative_offset_c + absorbed * params.radiative_gain_c + gh_base - lapse
        };

        // Isotropic hexagonal diffusion + true 3D tangent-vector wind advection
        let nbs = grid.neighbors(i);
        let mut diff_sum = 0.0f32;
        for &nb in nbs {
            diff_sum += temp_c[nb];
        }
        let diff_avg = diff_sum / (nbs.len().max(1) as f32);
        let upwind = grid.upwind_neighbor(i, wind_x[i], wind_y[i]);
        let t_adv = temp_c[upwind];

        let thermal_inertia = if elevation[i] <= sea_level { 0.14 } else { 0.28 };
        let mut t_next = temp_c[i] * (1.0 - thermal_inertia)
            + t_eq * (thermal_inertia * 0.68)
            + diff_avg * (thermal_inertia * 0.24)
            + t_adv * (thermal_inertia * 0.08);
        t_next = t_next.clamp(-90.0, 115.0);
        temp_scratch[i] = t_next;

        // Ice-sheet update (disabled on Daisyworld to isolate pure daisy albedo feedback)
        if is_daisyworld {
            ice[i] = 0.0;
        } else {
            let target_ice = if t_next < -8.0 {
                1.0
            } else if t_next < 2.0 {
                ((-t_next + 2.0) / 10.0).clamp(0.0, 1.0)
            } else {
                0.0
            };
            let ice_rate = if target_ice > ice[i] { 0.06 } else { 0.09 };
            ice[i] = (ice[i] + (target_ice - ice[i]) * ice_rate).clamp(0.0, 1.0);

            // Permafrost thaw methane release at high latitudes when warming past 0 C
            if lat.abs().to_degrees() > 55.0 && elevation[i] > sea_level && t_next > 1.0 && ice[i] > 0.05 {
                permafrost_ch4 += (grid.cell_area(i) / grid.total_area) * 0.008;
            }
        }
    }
    temp_c.copy_from_slice(temp_scratch);

    // 3. Moisture cycle: evaporation, true 3D hex wind advection, orographic rainout & forest transpiration
    for i in 0..n {
        let nbs = grid.neighbors(i);
        let mut nb_m_sum = 0.0f32;
        for &nb in nbs {
            nb_m_sum += moisture[nb];
        }
        let nb_m_avg = nb_m_sum / (nbs.len().max(1) as f32);
        let upwind = grid.upwind_neighbor(i, wind_x[i], wind_y[i]);
        let adv_m = moisture[upwind] * 0.55 + nb_m_avg * 0.30 + moisture[i] * 0.15;

        let evap = if elevation[i] <= sea_level {
            let warm = ((temp_c[i] + 5.0) / 35.0).clamp(0.05, 1.2);
            (0.26 * warm * (1.0 - ice[i] * 0.85)).clamp(0.0, 0.35)
        } else {
            // Forest evapotranspiration recycles inland moisture
            flora_cover[i] * 0.06
        };

        // Orographic lift: air rising over mountains drops rain on windward slope, leaves rain shadow leeward
        let climb = (elevation[i] - elevation[upwind]).max(0.0);
        let orographic_loss = climb * 0.55;
        let rain_loss = if elevation[i] > sea_level {
            0.09 + orographic_loss
        } else {
            0.04
        };

        let m_next = if is_daisyworld {
            0.60
        } else {
            (adv_m + evap - rain_loss).clamp(0.02, 1.0)
        };
        moist_scratch[i] = m_next;
    }
    moisture.copy_from_slice(moist_scratch);

    // 4. Atmospheric decay (aerosols settle out over years; CH4 oxidizes; sunshade slowly degrades)
    atmo.aerosols = (atmo.aerosols * 0.985).max(0.01);
    atmo.ch4 = (atmo.ch4 * 0.992 + permafrost_ch4).clamp(0.0, 1.0);
    atmo.toxins = (atmo.toxins * 0.996).clamp(0.0, 1.0);
    atmo.sunshade = (atmo.sunshade * 0.997).clamp(0.0, 0.35);
}
