use crate::grid::{GridTopology, HexSphereGrid};
use crate::rng::Rng;

#[derive(Clone, Debug)]
pub struct Plate {
    pub id: u8,
    pub is_continental: bool,
    pub base_elev: f32,
    pub euler_axis: [f32; 3],
    pub angular_speed: f32,
}

#[inline]
fn hash3(x: i32, y: i32, z: i32, seed: u64) -> f32 {
    let mut h = (x as u64).wrapping_mul(374_761_393)
        ^ (y as u64).wrapping_mul(668_265_263)
        ^ (z as u64).wrapping_mul(2_147_483_647)
        ^ seed.wrapping_mul(0x9E37_79B9_7F4A_7C15);
    h = (h ^ (h >> 13)).wrapping_mul(1_274_126_177);
    h ^= h >> 16;
    ((h & 0x00FF_FFFF) as f32) * (1.0 / 16_777_216.0)
}

#[inline]
fn smooth(t: f32) -> f32 {
    t * t * (3.0 - 2.0 * t)
}

fn value_noise_3d(p: [f32; 3], seed: u64) -> f32 {
    let ix = p[0].floor() as i32;
    let iy = p[1].floor() as i32;
    let iz = p[2].floor() as i32;
    let fx = smooth(p[0] - ix as f32);
    let fy = smooth(p[1] - iy as f32);
    let fz = smooth(p[2] - iz as f32);

    let mut acc = 0.0;
    for dz in 0..=1 {
        let wz = if dz == 0 { 1.0 - fz } else { fz };
        for dy in 0..=1 {
            let wy = if dy == 0 { 1.0 - fy } else { fy };
            for dx in 0..=1 {
                let wx = if dx == 0 { 1.0 - fx } else { fx };
                acc += wx * wy * wz * hash3(ix + dx, iy + dy, iz + dz, seed);
            }
        }
    }
    acc * 2.0 - 1.0
}

pub fn fbm_sphere(unit: [f32; 3], seed: u64, octaves: usize, base_freq: f32) -> f32 {
    let mut amp = 0.5;
    let mut freq = base_freq;
    let mut sum = 0.0;
    let mut norm = 0.0;
    for oct in 0..octaves {
        let p = [unit[0] * freq, unit[1] * freq, unit[2] * freq];
        sum += amp * value_noise_3d(p, seed.wrapping_add((oct as u64) * 1013));
        norm += amp;
        amp *= 0.5;
        freq *= 2.03;
    }
    if norm > 0.0 {
        sum / norm
    } else {
        0.0
    }
}

pub struct GeneratedGeo {
    pub plates: Vec<Plate>,
    pub plate_id: Vec<u8>,
    pub elevation: Vec<f32>,
    pub volcanism: Vec<f32>,
    pub soil_fertility: Vec<f32>,
    pub fossil_carbon: Vec<f32>,
}

/// Generate spherical Voronoi tectonic plates + Euler poles + fBm continents & mountain belts.
pub fn generate_planet(
    grid: &HexSphereGrid,
    seed: u64,
    continental_fraction: f32,
    roughness: f32,
) -> GeneratedGeo {
    let mut rng = Rng::from_seed(seed);
    let n = grid.len();
    let num_plates = 10usize;

    let mut seeds = Vec::with_capacity(num_plates);
    let mut plates = Vec::with_capacity(num_plates);
    for p in 0..num_plates {
        let cell = rng.range_usize(n);
        seeds.push(grid.unit_vec(cell));
        let is_cont = (p as f32) / (num_plates as f32) < continental_fraction;
        let ax = rng.range_f32(-1.0, 1.0);
        let ay = rng.range_f32(-1.0, 1.0);
        let az = rng.range_f32(-1.0, 1.0);
        let norm = (ax * ax + ay * ay + az * az).sqrt().max(1e-4);
        plates.push(Plate {
            id: p as u8,
            is_continental: is_cont,
            base_elev: if is_cont {
                rng.range_f32(0.08, 0.24)
            } else {
                rng.range_f32(-0.42, -0.18)
            },
            euler_axis: [ax / norm, ay / norm, az / norm],
            angular_speed: rng.range_f32(0.3, 1.0),
        });
    }

    let mut plate_id = vec![0u8; n];
    let mut elevation = vec![0.0f32; n];
    let mut volcanism = vec![0.0f32; n];
    let mut soil_fertility = vec![0.4f32; n];
    let mut fossil_carbon = vec![0.0f32; n];

    for i in 0..n {
        let u = grid.unit_vec(i);
        // Domain-warp plate boundaries slightly so continents look organic
        let warp = [
            u[0] + 0.16 * fbm_sphere(u, seed ^ 0x1111, 2, 2.5),
            u[1] + 0.16 * fbm_sphere(u, seed ^ 0x2222, 2, 2.5),
            u[2] + 0.16 * fbm_sphere(u, seed ^ 0x3333, 2, 2.5),
        ];
        let mut best_p = 0usize;
        let mut best_dot = -2.0f32;
        for (p, s) in seeds.iter().enumerate() {
            let dot = warp[0] * s[0] + warp[1] * s[1] + warp[2] * s[2];
            if dot > best_dot {
                best_dot = dot;
                best_p = p;
            }
        }
        plate_id[i] = best_p as u8;
        let detail = fbm_sphere(u, seed ^ 0x5555, 5, 2.4);
        let ridge = 1.0 - fbm_sphere(u, seed ^ 0x7777, 3, 4.2).abs();
        let e = plates[best_p].base_elev + detail * 0.34 * roughness + (ridge - 0.5) * 0.14 * roughness;
        elevation[i] = e.clamp(-0.95, 0.95);
    }

    // Detect plate boundaries for mountain ranges & volcanic arcs
    for i in 0..n {
        let p = plate_id[i] as usize;
        let mut boundary_conv = 0.0f32;
        for &nb in grid.neighbors(i) {
            let np = plate_id[nb] as usize;
            if np != p {
                let ui = grid.unit_vec(i);
                let un = grid.unit_vec(nb);
                let vi = cross(plates[p].euler_axis, ui, plates[p].angular_speed);
                let vn = cross(plates[np].euler_axis, un, plates[np].angular_speed);
                let rel = [vi[0] - vn[0], vi[1] - vn[1], vi[2] - vn[2]];
                let dir = [un[0] - ui[0], un[1] - ui[1], un[2] - ui[2]];
                let conv = rel[0] * dir[0] + rel[1] * dir[1] + rel[2] * dir[2];
                boundary_conv += conv;
            }
        }
        if boundary_conv.abs() > 1e-4 {
            let uplift = (boundary_conv * 2.2).clamp(-0.22, 0.38);
            elevation[i] = (elevation[i] + uplift).clamp(-0.95, 0.95);
            volcanism[i] = (boundary_conv.abs() * 3.5).clamp(0.0, 1.0);
        }
        soil_fertility[i] = if elevation[i] > 0.0 {
            (0.35 + 0.35 * volcanism[i]).clamp(0.1, 0.9)
        } else {
            0.25
        };
    }

    // Smooth elevation slightly so mountain belts have realistic slopes
    let mut smooth_e = elevation.clone();
    for i in 0..n {
        let nbs = grid.neighbors(i);
        let mut avg = elevation[i] * 2.0;
        for &nb in nbs {
            avg += elevation[nb];
        }
        smooth_e[i] = (avg / (2.0 + nbs.len() as f32)).clamp(-0.95, 0.95);
    }
    elevation = smooth_e;

    // Seed modest primordial fossil carbon pockets in sedimentary basins
    for i in 0..n {
        let u = grid.unit_vec(i);
        let pocket = fbm_sphere(u, seed ^ 0x9999, 3, 3.8);
        if elevation[i] > -0.1 && elevation[i] < 0.35 && pocket > 0.15 {
            fossil_carbon[i] = (pocket - 0.15) * 0.4;
        }
    }

    GeneratedGeo {
        plates,
        plate_id,
        elevation,
        volcanism,
        soil_fertility,
        fossil_carbon,
    }
}

#[inline]
pub fn cross(axis: [f32; 3], pos: [f32; 3], speed: f32) -> [f32; 3] {
    [
        (axis[1] * pos[2] - axis[2] * pos[1]) * speed,
        (axis[2] * pos[0] - axis[0] * pos[2]) * speed,
        (axis[0] * pos[1] - axis[1] * pos[0]) * speed,
    ]
}
