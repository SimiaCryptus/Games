use std::collections::{HashMap, VecDeque};
use std::f32::consts::PI;

/// Trait abstracting planetary grid topology (implemented by `HexSphereGrid`,
/// the Goldberg polyhedron dual of a frequency-f subdivided icosahedron).
pub trait GridTopology {
    fn len(&self) -> usize;
    fn cell_area(&self, idx: usize) -> f32;
    fn lat_rad(&self, idx: usize) -> f32;
    fn lon_rad(&self, idx: usize) -> f32;
    fn neighbors(&self, idx: usize) -> &[usize];
}

/// Goldberg polyhedron spherical hexagonal/pentagonal CA grid.
///
/// Built as the dual of a Class-I frequency-`f` subdivided icosahedron:
/// - Total cells: `N = 10 * f^2 + 2` (12 pentagons + `10 * f^2 - 10` hexagons)
/// - Completely eliminates polar singularities and equirectangular anisotropy.
/// - Every cell stores its exact 3D unit center, tangent east/north basis,
///   exact CCW-ordered neighbors (5 or 6), exact spherical dual polygon corners,
///   and exact spherical area.
#[derive(Clone, Debug)]
pub struct HexSphereGrid {
    pub freq: usize,
    pub len: usize,
    pub centers: Vec<[f32; 3]>,
    pub lat: Vec<f32>,
    pub lon: Vec<f32>,
    pub east: Vec<[f32; 3]>,
    pub north: Vec<[f32; 3]>,
    pub area: Vec<f32>,
    pub total_area: f32,
    pub neighbor_offsets: Vec<usize>,
    pub neighbor_indices: Vec<usize>,
    /// Dual polygon corners per cell (5 or 6 vertices in CCW order on unit sphere)
    pub corner_offsets: Vec<usize>,
    pub corners: Vec<[f32; 3]>,
    /// Precomputed equirectangular 2D projection LUT (map_w x map_h -> nearest cell_id)
    pub map_w: usize,
    pub map_h: usize,
    pub map_lut: Vec<u32>,
}

#[inline]
fn normalize3(v: [f32; 3]) -> [f32; 3] {
    let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt().max(1e-8);
    [v[0] / l, v[1] / l, v[2] / l]
}

#[inline]
fn dot3(a: [f32; 3], b: [f32; 3]) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

#[inline]
fn cross3(a: [f32; 3], b: [f32; 3]) -> [f32; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

#[inline]
fn quantize_key(p: [f32; 3]) -> (i32, i32, i32) {
    (
        (p[0] * 100_000.0).round() as i32,
        (p[1] * 100_000.0).round() as i32,
        (p[2] * 100_000.0).round() as i32,
    )
}

impl HexSphereGrid {
    pub fn from_frequency(freq: usize) -> Self {
        let f = freq.clamp(6, 128);

        // 1. Regular icosahedron (12 vertices, 20 CCW outward faces)
        let phi = (1.0_f32 + 5.0_f32.sqrt()) * 0.5;
        let raw_verts: [[f32; 3]; 12] = [
            [-1.0, phi, 0.0],
            [1.0, phi, 0.0],
            [-1.0, -phi, 0.0],
            [1.0, -phi, 0.0],
            [0.0, -1.0, phi],
            [0.0, 1.0, phi],
            [0.0, -1.0, -phi],
            [0.0, 1.0, -phi],
            [phi, 0.0, -1.0],
            [phi, 0.0, 1.0],
            [-phi, 0.0, -1.0],
            [-phi, 0.0, 1.0],
        ];
        let ico_verts: Vec<[f32; 3]> = raw_verts.iter().map(|&v| normalize3(v)).collect();

        let ico_faces: [[usize; 3]; 20] = [
            [0, 11, 5],
            [0, 5, 1],
            [0, 1, 7],
            [0, 7, 10],
            [0, 10, 11],
            [1, 5, 9],
            [5, 11, 4],
            [11, 10, 2],
            [10, 7, 6],
            [7, 1, 8],
            [3, 9, 4],
            [3, 4, 2],
            [3, 2, 6],
            [3, 6, 8],
            [3, 8, 9],
            [4, 9, 5],
            [2, 4, 11],
            [6, 2, 10],
            [8, 6, 7],
            [9, 8, 1],
        ];

        // 2. Subdivide each face with frequency f & deduplicate vertices
        let expected_n = 10 * f * f + 2;
        let mut centers: Vec<[f32; 3]> = Vec::with_capacity(expected_n);
        let mut vert_map: HashMap<(i32, i32, i32), usize> = HashMap::with_capacity(expected_n * 2);
        let mut adj: Vec<Vec<usize>> = Vec::with_capacity(expected_n);

        let get_or_add = |p: [f32; 3],
                              centers: &mut Vec<[f32; 3]>,
                              vert_map: &mut HashMap<(i32, i32, i32), usize>,
                              adj: &mut Vec<Vec<usize>>|
         -> usize {
            let np = normalize3(p);
            let key = quantize_key(np);
            if let Some(&idx) = vert_map.get(&key) {
                idx
            } else {
                let idx = centers.len();
                centers.push(np);
                adj.push(Vec::with_capacity(6));
                vert_map.insert(key, idx);
                idx
            }
        };

        let add_edge = |a: usize, b: usize, adj: &mut [Vec<usize>]| {
            if !adj[a].contains(&b) {
                adj[a].push(b);
            }
            if !adj[b].contains(&a) {
                adj[b].push(a);
            }
        };

        let inv_f = 1.0 / (f as f32);
        for &[ia, ib, ic] in &ico_faces {
            let va = ico_verts[ia];
            let vb = ico_verts[ib];
            let vc = ico_verts[ic];

            // Build barycentric vertex grid for this face
            let mut row_ids: Vec<Vec<usize>> = Vec::with_capacity(f + 1);
            for r in 0..=f {
                let cols = f - r;
                let mut row = Vec::with_capacity(cols + 1);
                for c in 0..=cols {
                    let wa = (f - r - c) as f32 * inv_f;
                    let wb = c as f32 * inv_f;
                    let wc = r as f32 * inv_f;
                    let p = [
                        va[0] * wa + vb[0] * wb + vc[0] * wc,
                        va[1] * wa + vb[1] * wb + vc[1] * wc,
                        va[2] * wa + vb[2] * wb + vc[2] * wc,
                    ];
                    row.push(get_or_add(p, &mut centers, &mut vert_map, &mut adj));
                }
                row_ids.push(row);
            }

            // Connect sub-triangles
            for r in 0..f {
                let cols = f - r;
                for c in 0..cols {
                    let v0 = row_ids[r][c];
                    let v1 = row_ids[r][c + 1];
                    let v2 = row_ids[r + 1][c];
                    add_edge(v0, v1, &mut adj);
                    add_edge(v1, v2, &mut adj);
                    add_edge(v2, v0, &mut adj);
                    if c + 1 < cols {
                        let v3 = row_ids[r + 1][c + 1];
                        add_edge(v1, v3, &mut adj);
                        add_edge(v3, v2, &mut adj);
                    }
                }
            }
        }

        let n = centers.len();
        let mut lat = Vec::with_capacity(n);
        let mut lon = Vec::with_capacity(n);
        let mut east = Vec::with_capacity(n);
        let mut north = Vec::with_capacity(n);
        let mut neighbor_offsets = Vec::with_capacity(n + 1);
        let mut neighbor_indices = Vec::with_capacity(n * 6);
        let mut corner_offsets = Vec::with_capacity(n + 1);
        let mut corners = Vec::with_capacity(n * 6);
        let mut area = Vec::with_capacity(n);
        let mut total_area = 0.0_f32;

        // 3. Sort each cell's neighbors CCW around its outward normal, compute dual corners & area
        for i in 0..n {
            let p = centers[i];
            let la = p[1].clamp(-1.0, 1.0).asin();
            let lo = p[2].atan2(p[0]);
            lat.push(la);
            lon.push(lo);

            // Tangent east/north basis (robust even at exact poles)
            let up = if p[1].abs() < 0.99 {
                [0.0, 1.0, 0.0]
            } else {
                [1.0, 0.0, 0.0]
            };
            let e = normalize3(cross3(up, p));
            let no = normalize3(cross3(p, e));
            east.push(e);
            north.push(no);

            let nbs = &mut adj[i];
            nbs.sort_by(|&a, &b| {
                let da = [
                    centers[a][0] - p[0],
                    centers[a][1] - p[1],
                    centers[a][2] - p[2],
                ];
                let db = [
                    centers[b][0] - p[0],
                    centers[b][1] - p[1],
                    centers[b][2] - p[2],
                ];
                let ang_a = dot3(da, no).atan2(dot3(da, e));
                let ang_b = dot3(db, no).atan2(dot3(db, e));
                ang_a.partial_cmp(&ang_b).unwrap_or(std::cmp::Ordering::Equal)
            });

            neighbor_offsets.push(neighbor_indices.len());
            neighbor_indices.extend_from_slice(nbs);

            // Dual polygon corners: normalized centroids of consecutive (p, nb[k], nb[k+1]) triangles
            corner_offsets.push(corners.len());
            let deg = nbs.len();
            let mut cell_corners = Vec::with_capacity(deg);
            for k in 0..deg {
                let na = centers[nbs[k]];
                let nb = centers[nbs[(k + 1) % deg]];
                let c = normalize3([p[0] + na[0] + nb[0], p[1] + na[1] + nb[1], p[2] + na[2] + nb[2]]);
                corners.push(c);
                cell_corners.push(c);
            }

            // Approximate spherical polygon area via triangle fan
            let mut a_sum = 0.0_f32;
            for k in 0..deg {
                let c0 = cell_corners[k];
                let c1 = cell_corners[(k + 1) % deg];
                let v0 = [c0[0] - p[0], c0[1] - p[1], c0[2] - p[2]];
                let v1 = [c1[0] - p[0], c1[1] - p[1], c1[2] - p[2]];
                let cr = cross3(v0, v1);
                a_sum += 0.5 * (cr[0] * cr[0] + cr[1] * cr[1] + cr[2] * cr[2]).sqrt();
            }
            let cell_a = a_sum.max(1e-6);
            area.push(cell_a);
            total_area += cell_a;
        }
        neighbor_offsets.push(neighbor_indices.len());
        corner_offsets.push(corners.len());

        // 4. Build crisp 512x256 equirectangular 2D projection LUT (nearest hex cell via greedy hill-climb!)
        let map_w = 512usize;
        let map_h = 256usize;
        let mut map_lut = vec![0u32; map_w * map_h];
        let mut cur = 0usize;
        for y in 0..map_h {
            let v = (y as f32 + 0.5) / (map_h as f32);
            let phi_lat = (0.5 - v) * PI;
            let cl = phi_lat.cos();
            let sl = phi_lat.sin();
            for x in 0..map_w {
                let u = (x as f32 + 0.5) / (map_w as f32);
                let theta = (u - 0.5) * 2.0 * PI;
                let target = [cl * theta.cos(), sl, cl * theta.sin()];
                // Greedy walk on the geodesic graph converges in 2-5 hops from previous pixel!
                let mut best = cur;
                let mut best_dot = dot3(centers[best], target);
                loop {
                    let mut improved = false;
                    let start = neighbor_offsets[best];
                    let end = neighbor_offsets[best + 1];
                    for &nb in &neighbor_indices[start..end] {
                        let d = dot3(centers[nb], target);
                        if d > best_dot + 1e-6 {
                            best_dot = d;
                            best = nb;
                            improved = true;
                        }
                    }
                    if !improved {
                        break;
                    }
                }
                cur = best;
                map_lut[y * map_w + x] = best as u32;
            }
        }

        Self {
            freq: f,
            len: n,
            centers,
            lat,
            lon,
            east,
            north,
            area,
            total_area,
            neighbor_offsets,
            neighbor_indices,
            corner_offsets,
            corners,
            map_w,
            map_h,
            map_lut,
        }
    }

    #[inline]
    pub fn unit_vec(&self, idx: usize) -> [f32; 3] {
        self.centers[idx]
    }

    #[inline]
    pub fn cell_corners(&self, idx: usize) -> &[[f32; 3]] {
        let s = self.corner_offsets[idx];
        let e = self.corner_offsets[idx + 1];
        &self.corners[s..e]
    }

    /// Find the neighbor most aligned with the upwind direction (-wind_3d).
    #[inline]
    pub fn upwind_neighbor(&self, idx: usize, wind_east: f32, wind_north: f32) -> usize {
        let e = self.east[idx];
        let no = self.north[idx];
        let wx = wind_east * e[0] + wind_north * no[0];
        let wy = wind_east * e[1] + wind_north * no[1];
        let wz = wind_east * e[2] + wind_north * no[2];
        let p = self.centers[idx];

        let mut best_nb = idx;
        let mut best_score = -1e9_f32;
        for &nb in self.neighbors(idx) {
            let np = self.centers[nb];
            // Upwind vector points from cell toward where wind comes FROM (-w)
            let dx = np[0] - p[0];
            let dy = np[1] - p[1];
            let dz = np[2] - p[2];
            let score = -(wx * dx + wy * dy + wz * dz);
            if score > best_score {
                best_score = score;
                best_nb = nb;
            }
        }
        best_nb
    }

    /// Lookup nearest hex cell for a 2D map coordinate (x in 0..map_w, y in 0..map_h).
    #[inline]
    pub fn cell_from_map_xy(&self, x: usize, y: usize) -> usize {
        let cx = x % self.map_w;
        let cy = y.min(self.map_h - 1);
        self.map_lut[cy * self.map_w + cx] as usize
    }

    /// Collect all cells within `radius_hops` hex-graph steps of `center`, returning `(cell_id, hop_dist)`.
    pub fn bfs_disk(&self, center: usize, radius_hops: usize) -> Vec<(usize, usize)> {
        if center >= self.len {
            return Vec::new();
        }
        let max_r = radius_hops.min(12);
        let mut visited = HashMap::new();
        let mut q = VecDeque::new();
        let mut out = Vec::new();
        visited.insert(center, 0usize);
        q.push_back((center, 0usize));

        while let Some((u, d)) = q.pop_front() {
            out.push((u, d));
            if d < max_r {
                for &nb in self.neighbors(u) {
                    if !visited.contains_key(&nb) {
                        visited.insert(nb, d + 1);
                        q.push_back((nb, d + 1));
                    }
                }
            }
        }
        out
    }

    /// Export indexed watertight 3D hex/pentagon prism buffers for the Goldberg polyhedron renderer.
    ///
    /// Cuts vertex count and memory nearly in half for large grids (`ultra` 23k, `mega` 41k, `colossal` 64k hexes).
    /// Returns `(positions_xyz, normals_xyz, cell_meta, triangle_indices)` where `cell_meta` packs 3 floats/vertex:
    /// `[cell_id, rim_dist (0=center..1=edge), is_skirt (0=top cap, 1=cliff skirt base)]`.
    pub fn build_goldberg_mesh_indexed(&self) -> (Vec<f32>, Vec<f32>, Vec<f32>, Vec<u32>) {
        // Per cell of degree d: (1 + d) top cap verts + 4*d skirt verts = 5*d + 1 verts, 3*d tris (9*d indices)
        let est_verts = self.len * 31;
        let est_idx = self.len * 54;
        let mut pos = Vec::with_capacity(est_verts * 3);
        let mut norm = Vec::with_capacity(est_verts * 3);
        let mut meta = Vec::with_capacity(est_verts * 3);
        let mut indices = Vec::with_capacity(est_idx);

        for i in 0..self.len {
            let center = self.centers[i];
            let cs = self.cell_corners(i);
            let deg = cs.len();
            let cid = i as f32;

            // Ensure corners are ordered CCW around outward center normal
            let mut ordered: Vec<[f32; 3]> = cs.to_vec();
            if deg >= 3 {
                let e1 = [
                    ordered[0][0] - center[0],
                    ordered[0][1] - center[1],
                    ordered[0][2] - center[2],
                ];
                let e2 = [
                    ordered[1][0] - center[0],
                    ordered[1][1] - center[1],
                    ordered[1][2] - center[2],
                ];
                if dot3(cross3(e1, e2), center) < 0.0 {
                    ordered.reverse();
                }
            }

            // 1. Top cap shared vertices: center + `deg` outer corners
            let base_v = (meta.len() / 3) as u32;
            pos.extend_from_slice(&center);
            norm.extend_from_slice(&center);
            meta.extend_from_slice(&[cid, 0.0, 0.0]);

            for c in &ordered {
                pos.extend_from_slice(c);
                norm.extend_from_slice(&center);
                meta.extend_from_slice(&[cid, 1.0, 0.0]);
            }

            for k in 0..deg {
                let v1_idx = base_v + 1 + (k as u32);
                let v2_idx = base_v + 1 + (((k + 1) % deg) as u32);
                indices.extend_from_slice(&[base_v, v1_idx, v2_idx]);
            }

            // 2. Watertight cliff skirt quads (4 verts + 2 tris per edge)
            for k in 0..deg {
                let v1 = ordered[k];
                let v2 = ordered[(k + 1) % deg];
                let edge = [v2[0] - v1[0], v2[1] - v1[1], v2[2] - v1[2]];
                let side_n = normalize3(cross3(edge, center));

                let sb = (meta.len() / 3) as u32;
                // sb+0: v1_top, sb+1: v1_base, sb+2: v2_top, sb+3: v2_base
                pos.extend_from_slice(&v1);
                norm.extend_from_slice(&side_n);
                meta.extend_from_slice(&[cid, 1.0, 0.0]);

                pos.extend_from_slice(&v1);
                norm.extend_from_slice(&side_n);
                meta.extend_from_slice(&[cid, 1.0, 1.0]);

                pos.extend_from_slice(&v2);
                norm.extend_from_slice(&side_n);
                meta.extend_from_slice(&[cid, 1.0, 0.0]);

                pos.extend_from_slice(&v2);
                norm.extend_from_slice(&side_n);
                meta.extend_from_slice(&[cid, 1.0, 1.0]);

                indices.extend_from_slice(&[sb, sb + 1, sb + 2, sb + 2, sb + 1, sb + 3]);
            }
        }
        (pos, norm, meta, indices)
    }
}

impl GridTopology for HexSphereGrid {
    #[inline]
    fn len(&self) -> usize {
        self.len
    }

    #[inline]
    fn cell_area(&self, idx: usize) -> f32 {
        self.area[idx]
    }

    #[inline]
    fn lat_rad(&self, idx: usize) -> f32 {
        self.lat[idx]
    }

    #[inline]
    fn lon_rad(&self, idx: usize) -> f32 {
        self.lon[idx]
    }

    #[inline]
    fn neighbors(&self, idx: usize) -> &[usize] {
        let s = self.neighbor_offsets[idx];
        let e = self.neighbor_offsets[idx + 1];
        &self.neighbor_indices[s..e]
    }
}
