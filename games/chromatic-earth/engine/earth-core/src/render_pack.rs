use crate::biome::Biome;
use crate::grid::GridTopology;
use crate::{OverlayKind, ScenarioId, World};

const FACTION_PALETTE: [[u8; 3]; 12] = [
    [245, 198, 66],
    [235, 96, 112],
    [82, 198, 245],
    [186, 122, 248],
    [250, 146, 68],
    [108, 232, 152],
    [244, 118, 206],
    [118, 154, 248],
    [224, 224, 104],
    [92, 228, 212],
    [248, 168, 132],
    [194, 234, 120],
];

#[inline]
fn lerp_u8(a: u8, b: u8, t: f32) -> u8 {
    let t = t.clamp(0.0, 1.0);
    (a as f32 + (b as f32 - a as f32) * t).round().clamp(0.0, 255.0) as u8
}

#[inline]
fn lerp_rgb(a: [u8; 3], b: [u8; 3], t: f32) -> [u8; 3] {
    [
        lerp_u8(a[0], b[0], t),
        lerp_u8(a[1], b[1], t),
        lerp_u8(a[2], b[2], t),
    ]
}

fn heatmap_temp(temp_c: f32) -> [u8; 3] {
    let t = ((temp_c + 40.0) / 90.0).clamp(0.0, 1.0);
    if t < 0.25 {
        lerp_rgb([28, 54, 168], [58, 192, 242], t / 0.25)
    } else if t < 0.55 {
        lerp_rgb([58, 192, 242], [96, 224, 118], (t - 0.25) / 0.30)
    } else if t < 0.80 {
        lerp_rgb([96, 224, 118], [248, 198, 56], (t - 0.55) / 0.25)
    } else {
        lerp_rgb([248, 198, 56], [232, 46, 42], (t - 0.80) / 0.20)
    }
}

/// Pack RGBA main map texture and auxiliary GPU texture:
/// - `rgba_out`: 4 bytes/cell (R, G, B, 255) for active OverlayKind
/// - `aux_out`: 4 bytes/cell:
///     R = normalized elevation (0..255)
///     G = night-side city lights / volcanic glow (0..255)
///     B = cloud & aerosol density (0..255)
///     A = war / nuclear flash intensity (0..255)
pub fn pack_render_buffers(world: &World, overlay: OverlayKind, rgba_out: &mut [u8], aux_out: &mut [u8]) {
    let n = world.grid.len();
    let is_daisy = world.scenario == ScenarioId::Daisyworld;

    for i in 0..n {
        let elev = world.elevation[i];
        let depth = world.sea_level - elev;
        let is_ocean = depth > 0.0;
        let biome_id = world.biome[i];
        let biome = match biome_id {
            0 => Biome::DeepOcean,
            1 => Biome::ShallowSea,
            2 => Biome::PolarIce,
            3 => Biome::Tundra,
            4 => Biome::BorealForest,
            5 => Biome::TemperateForest,
            6 => Biome::Grassland,
            7 => Biome::Savanna,
            8 => Biome::Rainforest,
            9 => Biome::HotDesert,
            10 => Biome::ColdDesert,
            11 => Biome::Wetland,
            12 => Biome::Alpine,
            13 => Biome::IndustrialSprawl,
            14 => Biome::BarrenWasteland,
            _ => Biome::IrradiatedScar,
        };

        let rgb = match overlay {
            OverlayKind::Biome => {
                if is_daisy {
                    let b_black = world.clade_bio[i];
                    let b_white = world.clade_bio[n + i];
                    let bare = (1.0 - b_black - b_white).clamp(0.0, 1.0);
                    let r = (bare * 134.0 + b_black * 44.0 + b_white * 246.0).clamp(0.0, 255.0) as u8;
                    let g = (bare * 132.0 + b_black * 48.0 + b_white * 244.0).clamp(0.0, 255.0) as u8;
                    let b = (bare * 126.0 + b_black * 64.0 + b_white * 224.0).clamp(0.0, 255.0) as u8;
                    [r, g, b]
                } else {
                    let mut c = biome.base_rgb();
                    if is_ocean {
                        if depth < 0.08 {
                            // Luminous turquoise continental shelf / reef water
                            let s_t = (depth / 0.08).clamp(0.0, 1.0);
                            c = lerp_rgb([56, 178, 198], [26, 112, 164], s_t);
                        } else {
                            let d_t = ((depth - 0.08) / 0.62).clamp(0.0, 1.0);
                            c = lerp_rgb([26, 112, 164], [9, 28, 68], d_t);
                        }
                        if world.ice[i] > 0.18 {
                            c = lerp_rgb(c, [232, 244, 254], world.ice[i]);
                        }
                    } else {
                        let land_h = (elev - world.sea_level).max(0.0);
                        let h_t = (land_h / 0.68).clamp(0.0, 1.0);

                        // Rich geological variation on barren/desert terrain so young worlds look sculpted & alive
                        if matches!(biome, Biome::HotDesert | Biome::ColdDesert) && world.flora_cover[i] < 0.12 {
                            let geo_band = if land_h < 0.045 {
                                [218, 198, 146] // Coastal sand & beaches
                            } else if world.volcanism[i] > 0.32 {
                                lerp_rgb([138, 108, 92], [74, 64, 68], (world.volcanism[i] - 0.32) * 1.4) // Volcanic basalt
                            } else if world.moisture[i] > 0.32 {
                                [154, 142, 104] // Alluvial clay / steppe
                            } else {
                                lerp_rgb([204, 164, 106], [162, 112, 82], (h_t * 1.5).clamp(0.0, 1.0)) // Ochre & red canyon rock
                            };
                            c = lerp_rgb(c, geo_band, 0.78);
                        }

                        // Highland slate & snow-dusted alpine peaks
                        if h_t > 0.42 {
                            c = lerp_rgb(c, [146, 148, 156], ((h_t - 0.42) * 1.4).clamp(0.0, 0.75));
                        }
                        if h_t > 0.68 || world.ice[i] > 0.22 {
                            let snow = world.ice[i].max((h_t - 0.68) * 2.4).clamp(0.0, 1.0);
                            c = lerp_rgb(c, [240, 247, 255], snow);
                        }

                        // Lush flora saturation boost
                        if world.flora_cover[i] > 0.18 {
                            let lush = ((world.flora_cover[i] - 0.18) * 0.65).clamp(0.0, 0.45);
                            c = lerp_rgb(c, [32, 146, 68], lush);
                        }

                        // Carved river valleys
                        if world.river_flux[i] > 0.24 {
                            c = lerp_rgb(c, [52, 164, 218], ((world.river_flux[i] - 0.24) * 1.25).clamp(0.0, 0.85));
                        }
                        // Active volcanic magma glow tint
                        if world.volcanism[i] > 0.72 {
                            c = lerp_rgb(c, [244, 98, 42], ((world.volcanism[i] - 0.72) * 2.2).clamp(0.0, 0.65));
                        }
                        if world.pop_density[i] > 0.12 {
                            let urban_t = (world.pop_density[i] * 0.65).clamp(0.0, 0.75);
                            c = lerp_rgb(c, [142, 128, 118], urban_t);
                        }
                        if world.war_intensity[i] > 0.2 {
                            c = lerp_rgb(c, [246, 86, 48], world.war_intensity[i] * 0.6);
                        }
                    }
                    c
                }
            }
            OverlayKind::Elevation => {
                if is_ocean {
                    let t = (depth / 0.75).clamp(0.0, 1.0);
                    lerp_rgb([42, 148, 198], [12, 24, 62], t)
                } else {
                    let t = ((elev - world.sea_level) / 0.85).clamp(0.0, 1.0);
                    let mut c = if t < 0.35 {
                        lerp_rgb([56, 168, 92], [218, 204, 102], t / 0.35)
                    } else if t < 0.72 {
                        lerp_rgb([218, 204, 102], [164, 92, 62], (t - 0.35) / 0.37)
                    } else {
                        lerp_rgb([164, 92, 62], [244, 246, 250], (t - 0.72) / 0.28)
                    };
                    // Highlight tectonic plate boundaries & volcanism
                    let p = world.plate_id[i];
                    let is_edge = world.grid.neighbors(i).iter().any(|&nb| world.plate_id[nb] != p);
                    if is_edge {
                        c = lerp_rgb(c, [255, 112, 64], 0.55);
                    }
                    c
                }
            }
            OverlayKind::Temperature => heatmap_temp(world.temp_c[i]),
            OverlayKind::Moisture => {
                if is_ocean {
                    [18, 52, 92]
                } else {
                    let m = world.moisture[i].clamp(0.0, 1.0);
                    let mut c = if m < 0.5 {
                        lerp_rgb([204, 162, 92], [92, 192, 134], m / 0.5)
                    } else {
                        lerp_rgb([92, 192, 134], [32, 136, 232], (m - 0.5) / 0.5)
                    };
                    if world.river_flux[i] > 0.22 {
                        c = lerp_rgb(c, [120, 226, 255], 0.75);
                    }
                    c
                }
            }
            OverlayKind::Biosphere => {
                let dom = world.dominant_clade[i] as usize;
                if dom < world.pack.clades.len() {
                    let base = world.pack.clades[dom].rgb;
                    let bio = world.clade_bio[dom * n + i].clamp(0.0, 1.0);
                    let bg = if is_ocean { [14, 30, 56] } else { [48, 44, 42] };
                    lerp_rgb(bg, base, (0.25 + 0.75 * bio).clamp(0.0, 1.0))
                } else if is_ocean {
                    [12, 26, 48]
                } else {
                    [44, 40, 38]
                }
            }
            OverlayKind::Civilization => {
                let bg = if is_ocean { [14, 28, 52] } else { [42, 46, 52] };
                let fac = world.faction_id[i] as usize;
                let mut c = if fac > 0 {
                    let fc = FACTION_PALETTE[(fac - 1) % FACTION_PALETTE.len()];
                    let dens = (world.pop_density[i] * 1.1).clamp(0.25, 1.0);
                    lerp_rgb(bg, fc, dens)
                } else if !is_ocean && world.fossil_carbon[i] > 0.25 {
                    // Show unmined fossil carbon basins as subtle dark-gold veins
                    lerp_rgb(bg, [124, 98, 48], (world.fossil_carbon[i] * 0.4).clamp(0.0, 0.55))
                } else {
                    bg
                };
                if world.local_pollution[i] > 0.2 {
                    c = lerp_rgb(c, [168, 96, 52], world.local_pollution[i] * 0.45);
                }
                if world.war_intensity[i] > 0.15 {
                    c = lerp_rgb(c, [255, 52, 44], world.war_intensity[i] * 0.85);
                }
                if world.radiation[i] > 0.2 {
                    c = lerp_rgb(c, [192, 255, 64], world.radiation[i] * 0.85);
                }
                c
            }
        };

        let p4 = i * 4;
        rgba_out[p4] = rgb[0];
        rgba_out[p4 + 1] = rgb[1];
        rgba_out[p4 + 2] = rgb[2];
        rgba_out[p4 + 3] = 255;

        // Auxiliary GPU texture channels
        let elev_u8 = (((elev + 1.0) * 0.5).clamp(0.0, 1.0) * 255.0) as u8;
        let city_glow = if world.pop_density[i] > 0.04 {
            let tier_boost = 0.25 + 0.15 * (world.tech_tier[i] as f32);
            (world.pop_density[i] * tier_boost * 255.0).clamp(0.0, 255.0) as u8
        } else if world.volcanism[i] > 0.65 {
            ((world.volcanism[i] - 0.65) * 320.0).clamp(0.0, 180.0) as u8
        } else {
            0
        };
        let cloud_u8 = if is_daisy {
            (world.atmo.aerosols * 120.0).clamp(0.0, 255.0) as u8
        } else {
            ((world.moisture[i] * 0.62 + world.atmo.aerosols * 0.85).clamp(0.0, 1.0) * 255.0) as u8
        };
        let flash_u8 = ((world.war_intensity[i].max(world.radiation[i]) * 255.0).clamp(0.0, 255.0)) as u8;

        aux_out[p4] = elev_u8;
        aux_out[p4 + 1] = city_glow;
        aux_out[p4 + 2] = cloud_u8;
        aux_out[p4 + 3] = flash_u8;
    }
}

/// Project per-hex-cell RGBA & Aux buffers onto the equirectangular 2D map LUT
/// with subtle hexagonal boundary shading.
pub fn pack_map2d_buffers(
    world: &World,
    cell_rgba: &[u8],
    cell_aux: &[u8],
    map_rgba_out: &mut [u8],
    map_aux_out: &mut [u8],
) {
    let mw = world.grid.map_w;
    let mh = world.grid.map_h;
    let lut = &world.grid.map_lut;

    for y in 0..mh {
        let row = y * mw;
        for x in 0..mw {
            let p = row + x;
            let cid = lut[p] as usize;
            let c4 = cid * 4;
            let p4 = p * 4;

            let right_cid = lut[row + ((x + 1) % mw)] as usize;
            let down_cid = if y + 1 < mh { lut[(y + 1) * mw + x] as usize } else { cid };
            let is_border = cid != right_cid || cid != down_cid;

            if is_border {
                // Subtle darkening along hex edges for crisp geodesic readability
                map_rgba_out[p4] = ((cell_rgba[c4] as u16) * 232 / 256) as u8;
                map_rgba_out[p4 + 1] = ((cell_rgba[c4 + 1] as u16) * 232 / 256) as u8;
                map_rgba_out[p4 + 2] = ((cell_rgba[c4 + 2] as u16) * 232 / 256) as u8;
                map_rgba_out[p4 + 3] = 255;
            } else {
                map_rgba_out[p4] = cell_rgba[c4];
                map_rgba_out[p4 + 1] = cell_rgba[c4 + 1];
                map_rgba_out[p4 + 2] = cell_rgba[c4 + 2];
                map_rgba_out[p4 + 3] = 255;
            }

            map_aux_out[p4] = cell_aux[c4];
            map_aux_out[p4 + 1] = cell_aux[c4 + 1];
            map_aux_out[p4 + 2] = cell_aux[c4 + 2];
            map_aux_out[p4 + 3] = cell_aux[c4 + 3];
        }
    }
}
