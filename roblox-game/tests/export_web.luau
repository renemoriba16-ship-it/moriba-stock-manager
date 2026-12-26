-- Exporte carte, créatures et réglages du vrai jeu pour la démo navigateur :
-- lune run tests/export_web.luau
local E = require("./engine")
local fs, serde = require("@lune/fs"), require("@lune/serde")
local Config, Creatures = E.module("Config.luau"), E.module("Creatures.luau")
local Builder, Map = E.module("CreatureBuilder.luau"), E.module("MapBuilder.luau")
Map.build()
local function r(n) return math.floor(n * 1000 + 0.5) / 1000 end
local terrain = {}
for i, t in Map.terrain do terrain[i] = { if t[1] == "ball" then 1 else 0, { r(t[2].X), r(t[2].Y), r(t[2].Z) }, { r(t[3].X), r(t[3].Y), r(t[3].Z) }, { r(t[4].R), r(t[4].G), r(t[4].B) } } end
local function dump(root)
	local out = {}
	for _, d in root:GetDescendants() do
		if d:IsA("BasePart") and d.Transparency < 1 then
			local shape = "Block"
			pcall(function() shape = d.Shape.Name end)
			if d:FindFirstChildOfClass("SpecialMesh") then shape = "Round" end
			local m = { d.CFrame:GetComponents() }
			for i, v in m do m[i] = r(v) end
			table.insert(out, { d.Name, if shape == "Ball" then 1 elseif shape == "Cylinder" then 2 elseif shape == "Round" then 1 else 0, { r(d.Size.X), r(d.Size.Y), r(d.Size.Z) }, m, { r(d.Color.R), r(d.Color.G), r(d.Color.B) }, if d.Material.Name == "Neon" then 1 elseif d.Material.Name == "Foil" then 2 elseif d.Material.Name == "Fabric" then 3 else 0, r(d.Transparency) })
		end
	end
	return out
end
local W = E.services.Workspace
local giant = dump(W.Map.Giant)
W.Map.Giant:Destroy()
local map = dump(W.Map)
local list = {}
for _, c in Creatures.List do
	local rc = Creatures.Rarities[c.rarity].color
	table.insert(list, { id = c.id, name = c.name, zone = c.zone, rarity = c.rarity, weight = c.weight, income = c.income, scale = Builder.scale(c), color = { rc.R, rc.G, rc.B }, parts = dump(Builder.build(c.id)), gold = dump(Builder.build(c.id, "Golden")) })
end
local slots = {}
for i, s in Map.bases[1].slots do slots[i] = { s.cf.X, s.cf.Y, s.cf.Z, if i % 2 == 1 then 1 else -1 } end
local zones = {}
for i, z in Config.Zones do zones[i] = { name = z.name, minSpeed = z.minSpeed, noise = z.noise, orbs = z.orbs, accent = { z.accent.R, z.accent.G, z.accent.B } } end
local cfg = { Giant = Config.Giant, zones = zones }
for _, k in { "BaseSpeed", "SpeedCostBase", "SpeedCostGrowth", "RebirthBase", "RebirthGrowth", "RebirthBonus", "IndexBonus", "StartSlots", "MaxSlots", "CarrySlow", "ZoneLength", "SpawnsPerZone" } do cfg[k] = Config[k] end
fs.writeFile("web/data.json", serde.encode("json", { terrain = terrain, map = map, giant = giant, creatures = list, slots = slots, config = cfg }))
