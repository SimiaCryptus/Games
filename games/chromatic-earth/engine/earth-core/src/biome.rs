#[repr(u8)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Biome {
    DeepOcean = 0,
    ShallowSea = 1,
    PolarIce = 2,
    Tundra = 3,
    BorealForest = 4,
    TemperateForest = 5,
    Grassland = 6,
    Savanna = 7,
    Rainforest = 8,
    HotDesert = 9,
    ColdDesert = 10,
    Wetland = 11,
    Alpine = 12,
    IndustrialSprawl = 13,
    BarrenWasteland = 14,
    IrradiatedScar = 15,
}

impl Biome {
    pub fn name(self) -> &'static str {
        match self {
            Biome::DeepOcean => "Deep Ocean",
            Biome::ShallowSea => "Shallow Sea",
            Biome::PolarIce => "Polar Ice",
            Biome::Tundra => "Tundra",
            Biome::BorealForest => "Boreal Forest",
            Biome::TemperateForest => "Temperate Forest",
            Biome::Grassland => "Grassland",
            Biome::Savanna => "Savanna",
            Biome::Rainforest => "Tropical Rainforest",
            Biome::HotDesert => "Hot Desert",
            Biome::ColdDesert => "Cold Desert",
            Biome::Wetland => "Wetland",
            Biome::Alpine => "Alpine Peak",
            Biome::IndustrialSprawl => "Industrial Sprawl",
            Biome::BarrenWasteland => "Barren Wasteland",
            Biome::IrradiatedScar => "Irradiated Crater",
        }
    }

    pub fn base_rgb(self) -> [u8; 3] {
        match self {
            Biome::DeepOcean => [14, 48, 92],
            Biome::ShallowSea => [32, 108, 152],
            Biome::PolarIce => [232, 242, 250],
            Biome::Tundra => [138, 152, 146],
            Biome::BorealForest => [42, 92, 68],
            Biome::TemperateForest => [54, 128, 66],
            Biome::Grassland => [132, 168, 76],
            Biome::Savanna => [178, 162, 82],
            Biome::Rainforest => [24, 106, 52],
            Biome::HotDesert => [212, 178, 114],
            Biome::ColdDesert => [164, 154, 136],
            Biome::Wetland => [68, 118, 94],
            Biome::Alpine => [172, 176, 182],
            Biome::IndustrialSprawl => [118, 108, 104],
            Biome::BarrenWasteland => [132, 104, 82],
            Biome::IrradiatedScar => [92, 72, 84],
        }
    }

    pub fn base_albedo(self) -> f32 {
        match self {
            Biome::DeepOcean => 0.06,
            Biome::ShallowSea => 0.09,
            Biome::PolarIce => 0.78,
            Biome::Tundra => 0.32,
            Biome::BorealForest => 0.13,
            Biome::TemperateForest => 0.15,
            Biome::Grassland => 0.22,
            Biome::Savanna => 0.26,
            Biome::Rainforest => 0.11,
            Biome::HotDesert => 0.38,
            Biome::ColdDesert => 0.34,
            Biome::Wetland => 0.14,
            Biome::Alpine => 0.45,
            Biome::IndustrialSprawl => 0.21,
            Biome::BarrenWasteland => 0.33,
            Biome::IrradiatedScar => 0.24,
        }
    }
}

#[inline]
pub fn classify_biome(
    elev: f32,
    sea_level: f32,
    temp_c: f32,
    moisture: f32,
    ice: f32,
    flora: f32,
    pop_density: f32,
    toxins: f32,
    radiation: f32,
    river_flux: f32,
) -> Biome {
    if radiation > 0.42 {
        return Biome::IrradiatedScar;
    }
    if ice > 0.55 {
        return Biome::PolarIce;
    }
    let depth = sea_level - elev;
    if depth > 0.0 {
        if temp_c < -6.0 && ice > 0.3 {
            return Biome::PolarIce;
        }
        return if depth > 0.18 {
            Biome::DeepOcean
        } else {
            Biome::ShallowSea
        };
    }

    let land_h = elev - sea_level;
    if pop_density > 0.42 {
        return Biome::IndustrialSprawl;
    }
    if toxins > 0.55 {
        return Biome::BarrenWasteland;
    }
    if land_h > 0.52 {
        return Biome::Alpine;
    }
    if temp_c < -4.0 {
        return Biome::Tundra;
    }
    if moisture < 0.16 && flora < 0.15 {
        return if temp_c < 8.0 {
            Biome::ColdDesert
        } else {
            Biome::HotDesert
        };
    }
    if river_flux > 0.45 && moisture > 0.55 && land_h < 0.14 {
        return Biome::Wetland;
    }
    if flora < 0.08 {
        return if temp_c > 12.0 {
            Biome::HotDesert
        } else {
            Biome::ColdDesert
        };
    }
    if temp_c < 5.0 {
        return if moisture > 0.35 {
            Biome::BorealForest
        } else {
            Biome::Tundra
        };
    }
    if temp_c < 20.0 {
        if moisture > 0.48 && flora > 0.32 {
            Biome::TemperateForest
        } else if moisture > 0.22 {
            Biome::Grassland
        } else {
            Biome::ColdDesert
        }
    } else if moisture > 0.62 && flora > 0.4 {
        Biome::Rainforest
    } else if moisture > 0.32 {
        Biome::Savanna
    } else {
        Biome::HotDesert
    }
}
