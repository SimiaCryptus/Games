use earth_core::grid::GridTopology;
use earth_core::render_pack::{pack_map2d_buffers, pack_render_buffers};
use earth_core::{DifficultyParams, OverlayKind, ScenarioId, TimeScale, ToolKind, World};
use std::cell::RefCell;

struct WasmSim {
    world: World,
    overlay: OverlayKind,
    cell_rgba: Vec<u8>,
    cell_aux: Vec<u8>,
    map_rgba: Vec<u8>,
    map_aux: Vec<u8>,
    mesh_pos: Vec<f32>,
    mesh_norm: Vec<f32>,
    mesh_cid: Vec<f32>,
    mesh_idx: Vec<u32>,
    last_json: Vec<u8>,
}

impl WasmSim {
    fn new() -> Self {
        let world = World::new("standard", ScenarioId::LivingEarth, 42);
        let n = world.grid.len();
        let m = world.grid.map_w * world.grid.map_h;
        let (mesh_pos, mesh_norm, mesh_cid, mesh_idx) = world.grid.build_goldberg_mesh_indexed();
        let mut s = Self {
            world,
            overlay: OverlayKind::Biome,
            cell_rgba: vec![0u8; n * 4],
            cell_aux: vec![0u8; n * 4],
            map_rgba: vec![0u8; m * 4],
            map_aux: vec![0u8; m * 4],
            mesh_pos,
            mesh_norm,
            mesh_cid,
            mesh_idx,
            last_json: Vec::new(),
        };
        s.refresh_buffers();
        s
    }

    fn rebuild_mesh(&mut self) {
        let (p, nm, c, idx) = self.world.grid.build_goldberg_mesh_indexed();
        self.mesh_pos = p;
        self.mesh_norm = nm;
        self.mesh_cid = c;
        self.mesh_idx = idx;
    }

    fn refresh_buffers(&mut self) {
        let n = self.world.grid.len();
        if self.cell_rgba.len() != n * 4 {
            self.cell_rgba.resize(n * 4, 0);
            self.cell_aux.resize(n * 4, 0);
        }
        let m = self.world.grid.map_w * self.world.grid.map_h;
        if self.map_rgba.len() != m * 4 {
            self.map_rgba.resize(m * 4, 0);
            self.map_aux.resize(m * 4, 0);
        }
        pack_render_buffers(&self.world, self.overlay, &mut self.cell_rgba, &mut self.cell_aux);
        pack_map2d_buffers(
            &self.world,
            &self.cell_rgba,
            &self.cell_aux,
            &mut self.map_rgba,
            &mut self.map_aux,
        );
    }

    fn set_json(&mut self, s: String) -> usize {
        self.last_json = s.into_bytes();
        self.last_json.len()
    }
}

thread_local! {
    static SIM: RefCell<WasmSim> = RefCell::new(WasmSim::new());
}

fn read_str(ptr: *const u8, len: usize) -> String {
    if ptr.is_null() || len == 0 {
        return String::new();
    }
    let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
    String::from_utf8_lossy(slice).into_owned()
}

#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buf = Vec::with_capacity(len);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

#[no_mangle]
pub extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if !ptr.is_null() && len > 0 {
        unsafe {
            let _ = Vec::from_raw_parts(ptr, 0, len);
        }
    }
}

#[no_mangle]
pub extern "C" fn json_ptr() -> *const u8 {
    SIM.with(|s| s.borrow().last_json.as_ptr())
}

#[no_mangle]
pub extern "C" fn json_len() -> usize {
    SIM.with(|s| s.borrow().last_json.len())
}

#[no_mangle]
pub extern "C" fn cell_count() -> u32 {
    SIM.with(|s| s.borrow().world.grid.len() as u32)
}

#[no_mangle]
pub extern "C" fn cell_rgba_ptr() -> *const u8 {
    SIM.with(|s| s.borrow().cell_rgba.as_ptr())
}

#[no_mangle]
pub extern "C" fn cell_rgba_len() -> usize {
    SIM.with(|s| s.borrow().cell_rgba.len())
}

#[no_mangle]
pub extern "C" fn cell_aux_ptr() -> *const u8 {
    SIM.with(|s| s.borrow().cell_aux.as_ptr())
}

#[no_mangle]
pub extern "C" fn cell_aux_len() -> usize {
    SIM.with(|s| s.borrow().cell_aux.len())
}

#[no_mangle]
pub extern "C" fn map_width() -> u32 {
    SIM.with(|s| s.borrow().world.grid.map_w as u32)
}

#[no_mangle]
pub extern "C" fn map_height() -> u32 {
    SIM.with(|s| s.borrow().world.grid.map_h as u32)
}

#[no_mangle]
pub extern "C" fn map_rgba_ptr() -> *const u8 {
    SIM.with(|s| s.borrow().map_rgba.as_ptr())
}

#[no_mangle]
pub extern "C" fn map_rgba_len() -> usize {
    SIM.with(|s| s.borrow().map_rgba.len())
}

#[no_mangle]
pub extern "C" fn map_aux_ptr() -> *const u8 {
    SIM.with(|s| s.borrow().map_aux.as_ptr())
}

#[no_mangle]
pub extern "C" fn map_aux_len() -> usize {
    SIM.with(|s| s.borrow().map_aux.len())
}

#[no_mangle]
pub extern "C" fn mesh_vert_count() -> u32 {
    SIM.with(|s| (s.borrow().mesh_cid.len() / 3) as u32)
}

#[no_mangle]
pub extern "C" fn mesh_pos_ptr() -> *const f32 {
    SIM.with(|s| s.borrow().mesh_pos.as_ptr())
}

#[no_mangle]
pub extern "C" fn mesh_norm_ptr() -> *const f32 {
    SIM.with(|s| s.borrow().mesh_norm.as_ptr())
}

#[no_mangle]
pub extern "C" fn mesh_cid_ptr() -> *const f32 {
    SIM.with(|s| s.borrow().mesh_cid.as_ptr())
}

#[no_mangle]
pub extern "C" fn mesh_idx_count() -> u32 {
    SIM.with(|s| s.borrow().mesh_idx.len() as u32)
}

#[no_mangle]
pub extern "C" fn mesh_idx_ptr() -> *const u32 {
    SIM.with(|s| s.borrow().mesh_idx.as_ptr())
}

#[no_mangle]
pub extern "C" fn init_world(
    grid_ptr: *const u8,
    grid_len: usize,
    scenario_ptr: *const u8,
    scenario_len: usize,
    seed: u32,
) -> usize {
    let grid_str = read_str(grid_ptr, grid_len);
    let scen_str = read_str(scenario_ptr, scenario_len);
    let scenario = ScenarioId::from_str_id(&scen_str);
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        let prev_diff = sim.world.difficulty;
        sim.world = World::new(&grid_str, scenario, seed as u64);
        sim.world.difficulty = prev_diff;
        sim.rebuild_mesh();
        sim.refresh_buffers();
        let j = sim.world.telemetry_json();
        sim.set_json(j)
    })
}

#[no_mangle]
pub extern "C" fn step_ticks(count: u32) -> usize {
    let steps = count.clamp(1, 1000);
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        let mut latest_milestone: Option<String> = None;
        for _ in 0..steps {
            let t = sim.world.step();
            if let Some(m) = &t.new_milestone {
                latest_milestone = Some(m.clone());
            }
        }
        if latest_milestone.is_some() {
            sim.world.last_telemetry.new_milestone = latest_milestone;
        }
        sim.refresh_buffers();
        let j = sim.world.telemetry_json();
        sim.set_json(j)
    })
}

#[no_mangle]
pub extern "C" fn set_overlay(ptr: *const u8, len: usize) {
    let ov = OverlayKind::from_str_id(&read_str(ptr, len));
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        sim.overlay = ov;
        sim.refresh_buffers();
    });
}

#[no_mangle]
pub extern "C" fn set_time_scale(ptr: *const u8, len: usize, auto_scale: u32) {
    let ts = TimeScale::from_str_id(&read_str(ptr, len));
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        sim.world.time_scale = ts;
        sim.world.auto_scale = auto_scale != 0;
    });
}

#[no_mangle]
pub extern "C" fn set_difficulty(
    climate_sens: f32,
    consumption: f32,
    war: f32,
    disaster: f32,
    allow_nukes: u32,
) {
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        sim.world.difficulty = DifficultyParams {
            climate_sensitivity: climate_sens.clamp(0.4, 2.2),
            consumption_mult: consumption.clamp(0.3, 2.5),
            war_mult: war.clamp(0.2, 2.5),
            disaster_mult: disaster.clamp(0.2, 2.5),
            allow_nukes: allow_nukes != 0,
        };
    });
}

#[no_mangle]
pub extern "C" fn apply_tool_cell(cell_id: u32, tool_ptr: *const u8, tool_len: usize, radius: i32) -> usize {
    let tool = ToolKind::from_str_id(&read_str(tool_ptr, tool_len));
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        sim.world.apply_tool_cell(cell_id as usize, tool, radius);
        sim.refresh_buffers();
        let j = sim.world.telemetry_json();
        sim.set_json(j)
    })
}

#[no_mangle]
pub extern "C" fn apply_tool(x: u32, y: u32, tool_ptr: *const u8, tool_len: usize, radius: i32) -> usize {
    let tool = ToolKind::from_str_id(&read_str(tool_ptr, tool_len));
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        sim.world.apply_tool(x as usize, y as usize, tool, radius);
        sim.refresh_buffers();
        let j = sim.world.telemetry_json();
        sim.set_json(j)
    })
}

#[no_mangle]
pub extern "C" fn inspect_cell_id(cell_id: u32) -> usize {
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        let j = sim.world.inspect_cell_id_json(cell_id as usize);
        sim.set_json(j)
    })
}

#[no_mangle]
pub extern "C" fn inspect_cell(x: u32, y: u32) -> usize {
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        let j = sim.world.inspect_cell_json(x as usize, y as usize);
        sim.set_json(j)
    })
}

#[no_mangle]
pub extern "C" fn get_telemetry() -> usize {
    SIM.with(|s| {
        let mut sim = s.borrow_mut();
        let j = sim.world.telemetry_json();
        sim.set_json(j)
    })
}
