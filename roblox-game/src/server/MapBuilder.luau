-- Génère toute la carte au démarrage du serveur : place centrale, bases, vallée, géant.
local Lighting = game:GetService("Lighting")
local Shared = game:GetService("ReplicatedStorage").Shared
local Config = require(Shared.Config)

local Map = { bases = {} }

local V, C, A = Vector3.new, CFrame.new, CFrame.Angles
local rgb = Color3.fromRGB
local BALL, CYL = Enum.PartType.Ball, Enum.PartType.Cylinder
local rng = Random.new(7)

local function part(parent, props)
	local p = Instance.new("Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.SmoothPlastic
	for k, v in props do
		p[k] = v
	end
	p.Parent = parent
	return p
end

local function deco(parent, props)
	props.CanCollide = false
	props.CanTouch = false
	props.CanQuery = false
	return part(parent, props)
end

-- pièce ronde (ellipsoïde), purement décorative
local function blob(parent, name, size, cf, color, material, transparency)
	local p = deco(parent, { Name = name, Size = size, CFrame = cf, Color = color, Material = material or Enum.Material.SmoothPlastic, Transparency = transparency or 0 })
	local mesh = Instance.new("SpecialMesh")
	mesh.MeshType = Enum.MeshType.Sphere
	mesh.Parent = p
	return p
end

local function glow(parent, color, range, brightness)
	local l = Instance.new("PointLight")
	l.Color = color
	l.Range = range
	l.Brightness = brightness or 1.5
	l.Parent = parent
end

local function particles(parent, color, rate, props)
	local e = Instance.new("ParticleEmitter")
	e.Color = ColorSequence.new(color)
	e.Rate = rate
	e.LightEmission = 1
	e.Lifetime = NumberRange.new(4, 7)
	e.Speed = NumberRange.new(0.5, 2)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Size = NumberSequence.new(0.45)
	for k, v in props or {} do
		e[k] = v
	end
	e.Parent = parent
end

-- Relief : chaque opération est aussi gardée dans Map.terrain (exportée vers la démo web)
Map.terrain = {}
local M = Enum.Material
local TERRAIN = {
	[M.Grass] = rgb(112, 198, 104), [M.LeafyGrass] = rgb(86, 176, 96), [M.Rock] = rgb(134, 120, 158),
	[M.Sand] = rgb(255, 178, 212), [M.Sandstone] = rgb(255, 122, 172), [M.Snow] = rgb(236, 245, 255), [M.Glacier] = rgb(132, 196, 246),
	[M.Basalt] = rgb(66, 44, 54), [M.CrackedLava] = rgb(255, 104, 40), [M.Slate] = rgb(132, 104, 214), [M.Limestone] = rgb(92, 190, 214),
	[M.Asphalt] = rgb(42, 32, 78), [M.Mud] = rgb(104, 46, 158),
}
local function ground(size, pos, material)
	workspace.Terrain:FillBlock(C(pos), size, material)
	table.insert(Map.terrain, { "block", pos, size, TERRAIN[material] })
end
local function hill(pos, radius, material)
	workspace.Terrain:FillBall(pos, radius, material)
	table.insert(Map.terrain, { "ball", pos, V(radius, radius, radius), TERRAIN[material] })
end

local function sign(target, face, text, color)
	local gui = Instance.new("SurfaceGui")
	gui.Face = face
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 25
	gui.LightInfluence = 0
	local t = Instance.new("TextLabel")
	t.Name = "Text"
	t.Size = UDim2.fromScale(0.94, 0.86)
	t.Position = UDim2.fromScale(0.03, 0.07)
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.FredokaOne
	t.TextScaled = true
	t.Text = text
	t.TextColor3 = color or Color3.new(1, 1, 1)
	t.TextStrokeTransparency = 0.4
	t.Parent = gui
	gui.Parent = target
	return t
end

local function lighting()
	Lighting.ClockTime = 18.05
	Lighting.GeographicLatitude = 28
	Lighting.Brightness = 2.6
	Lighting.Ambient = rgb(92, 78, 138)
	Lighting.OutdoorAmbient = rgb(138, 118, 188)
	Lighting.EnvironmentDiffuseScale = 0.7
	Lighting.EnvironmentSpecularScale = 0.8
	Lighting.ShadowSoftness = 0.35
	Lighting.GlobalShadows = true
	local function add(class, props)
		local o = Instance.new(class)
		for k, v in props do
			o[k] = v
		end
		o.Parent = Lighting
	end
	add("Atmosphere", { Density = 0.27, Offset = 0.1, Color = rgb(246, 186, 222), Decay = rgb(110, 84, 180), Glare = 0.4, Haze = 1.6 })
	add("BloomEffect", { Intensity = 0.7, Size = 30, Threshold = 1.3 })
	add("SunRaysEffect", { Intensity = 0.09, Spread = 0.8 })
	add("DepthOfFieldEffect", { FarIntensity = 0.12, NearIntensity = 0, FocusDistance = 60, InFocusRadius = 160 })
	add("ColorCorrectionEffect", { Name = "Grade", Contrast = 0.12, Saturation = 0.18 })
	add("Sky", { StarCount = 5000, SunAngularSize = 14, MoonAngularSize = 20 })
	local clouds = Instance.new("Clouds")
	clouds.Cover = 0.55
	clouds.Density = 0.5
	clouds.Color = rgb(255, 214, 236)
	clouds.Parent = workspace.Terrain
	for material, color in TERRAIN do
		workspace.Terrain:SetMaterialColor(material, color)
	end
end

local HUES = { rgb(255, 128, 128), rgb(255, 178, 92), rgb(250, 220, 96), rgb(130, 220, 130), rgb(100, 214, 220), rgb(110, 160, 255), rgb(182, 134, 255), rgb(255, 140, 210) }


local function tree(f, x, z, s, leaf)
	part(f, { Name = "Trunk", Shape = CYL, Size = V(11 * s, 2.6 * s, 2.6 * s), CFrame = C(x, 5 * s, z) * A(0, 0, math.rad(90)), Color = rgb(140, 94, 92), Material = Enum.Material.Wood })
	for i = 0, 6 do
		local t = i * 2.4
		local r = if i == 0 then 0 else 3.6 * s
		local w = (if i == 0 then 11 else rng:NextNumber(6.5, 8.5)) * s
		blob(f, "Leaf", V(w, w * 0.85, w), C(x + math.cos(t) * r, (13 + (i % 3) * 1.7) * s, z + math.sin(t) * r), leaf:Lerp(Color3.new(1, 1, 1), (i % 3) * 0.13))
	end
end

local function lantern(f, x, z, color)
	part(f, { Name = "Post", Shape = CYL, Size = V(9, 0.7, 0.7), CFrame = C(x, 4.5, z) * A(0, 0, math.rad(90)), Color = rgb(84, 62, 130) })
	blob(f, "Foot", V(2.2, 1, 2.2), C(x, 0.3, z), rgb(84, 62, 130))
	local lamp = blob(f, "Lamp", V(2.6, 3, 2.6), C(x, 10, z), color, Enum.Material.Neon)
	blob(f, "LampTop", V(3, 1, 3), C(x, 11.4, z), rgb(84, 62, 130))
	glow(lamp, color, 26, 1.6)
end

local function plaza(root)
	local f = Instance.new("Folder")
	f.Name = "Plaza"
	f.Parent = root
	ground(V(280, 16, 260), V(0, -8, 126), Enum.Material.Grass)
	part(f, { Name = "Path", Size = V(38, 1, 228), CFrame = C(0, -0.3, 116), Color = rgb(236, 206, 196), Material = Enum.Material.Sandstone })
	-- pavés arrondis
	for row = 0, 27 do
		for col = -2, 2 do
			local w = rng:NextNumber(5.6, 6.8)
			local shift = if row % 2 == 0 then 0 else 3.4
			blob(f, "Cobble", V(w, 0.8, w), C(col * 7 + shift - 1.7, 0.15, 8 + row * 7.8), rgb(255, 228, 206):Lerp(rgb(222, 178, 206), rng:NextNumber()))
		end
	end
	for z = 14, 216, 47 do
		lantern(f, -23, z, rgb(255, 214, 130))
		lantern(f, 23, z, rgb(255, 214, 130))
	end
	-- ligne de sécurité et arche
	local safe = part(f, { Name = "SafeLine", Size = V(Config.ValleyHalfWidth * 2, 0.5, 3), CFrame = C(0, 0.05, 2), Color = rgb(90, 255, 170), Material = Enum.Material.Neon })
	glow(safe, rgb(90, 255, 170), 30, 1)
	local arch = part(f, { Name = "Arch", Size = V(66, 11, 2), CFrame = C(0, 27, 4), Color = rgb(84, 60, 156) })
	deco(f, { Name = "ArchTrim", Size = V(70, 1.4, 3), CFrame = C(0, 33, 4), Color = rgb(255, 208, 96), Material = Enum.Material.Foil })
	deco(f, { Name = "ArchTrim", Size = V(70, 1.4, 3), CFrame = C(0, 21, 4), Color = rgb(255, 208, 96), Material = Enum.Material.Foil })
	for _, x in { -36, 36 } do
		part(f, { Name = "Post", Shape = CYL, Size = V(36, 6, 6), CFrame = C(x, 18, 4) * A(0, 0, math.rad(90)), Color = rgb(112, 84, 190) })
		blob(f, "PostBase", V(11, 6, 11), C(x, 1, 4), rgb(84, 60, 156))
		for i = 0, 2 do
			blob(f, "PostRing", V(7.6, 1.6, 7.6), C(x, 9 + i * 11, 4), rgb(255, 208, 96), Enum.Material.Foil)
		end
		glow(blob(f, "Moon", V(10, 10, 10), C(x, 41, 4), rgb(255, 236, 170), Enum.Material.Neon), rgb(255, 226, 150), 50, 2)
	end
	for i = -6, 6 do -- nuages sur l'arche
		blob(f, "Puff", V(9, 6, 6), C(i * 4.6, 35 + (i % 2) * 1.5 + 3 - math.abs(i) * 0.4, 4), rgb(255, 246, 255))
	end
	sign(arch, Enum.NormalId.Back, "SHHH… DON'T WAKE THE GIANT!", rgb(255, 240, 170))
	sign(arch, Enum.NormalId.Front, "SAFE ZONE", rgb(150, 255, 200))
	for _, w in { { V(2, 90, 260), C(-124, 30, 125) }, { V(2, 90, 260), C(124, 30, 125) }, { V(260, 90, 2), C(0, 30, 250) }, { V(70, 90, 2), C(-95, 30, -1) }, { V(70, 90, 2), C(95, 30, -1) } } do
		part(f, { Name = "Bound", Size = w[1], CFrame = w[2], Transparency = 1 })
	end
	-- collines tout autour
	for z = -8, 262, 27 do
		for _, side in { -1, 1 } do
			hill(V(side * rng:NextNumber(140, 150), rng:NextNumber(-4, 6), z), rng:NextNumber(22, 32), Enum.Material.LeafyGrass)
		end
	end
	for x = -120, 120, 30 do
		hill(V(x, rng:NextNumber(-6, 4), 272), rng:NextNumber(24, 32), Enum.Material.LeafyGrass)
	end
	for i, p in { { -110, 6 }, { 110, 6 }, { -108, 208 }, { 108, 208 }, { -74, 226 }, { 74, 226 }, { -45, 238 }, { 45, 238 }, { -112, 80 }, { 112, 128 } } do
		tree(f, p[1], p[2], rng:NextNumber(1, 1.4), if i % 2 == 0 then rgb(255, 150, 200) else rgb(196, 134, 246))
	end
	for i = 1, 26 do -- buissons fleuris le long du chemin
		local side = if i % 2 == 0 then 1 else -1
		local z = 6 + i * 8
		local x = side * rng:NextNumber(24.5, 27)
		blob(f, "Bush", V(4, 3, 4), C(x, 0.8, z), rgb(84, 178, 104))
		blob(f, "Bloom", V(1.3, 1.1, 1.3), C(x - side * 1.1, 2.1, z + 0.5), HUES[i % #HUES + 1])
		blob(f, "Bloom", V(1.1, 0.9, 1.1), C(x + side * 0.5, 2.5, z - 0.8), HUES[(i + 3) % #HUES + 1])
	end
	-- classement mondial
	local board = part(f, { Name = "Leaderboard", Size = V(34, 26, 2), CFrame = C(0, 17, 232), Color = rgb(48, 34, 92) })
	deco(f, { Name = "BoardFrame", Size = V(37, 29, 1.6), CFrame = C(0, 17, 232.6), Color = rgb(255, 208, 96), Material = Enum.Material.Foil })
	blob(f, "BoardBase", V(48, 9, 12), C(0, 1, 233), rgb(255, 246, 255))
	Map.boardText = sign(board, Enum.NormalId.Front, "🏆 TOP EARNERS", rgb(255, 236, 160))
	Map.boardText.TextYAlignment = Enum.TextYAlignment.Top
	-- lucioles
	local air = deco(f, { Name = "Air", Size = V(200, 20, 230), CFrame = C(0, 14, 120), Transparency = 1 })
	particles(air, rgb(255, 230, 150), 26)
	-- îles et nuages flottants
	for i = 1, 22 do
		local side = if i % 2 == 0 then 1 else -1
		local x, y, z = side * rng:NextNumber(150, 330), rng:NextNumber(70, 170), 180 - i * 50
		for k = 1, 5 do
			local w = rng:NextNumber(26, 54)
			blob(f, "Cloud", V(w, w * 0.45, w * 0.7), C(x + (k - 3) * 17, y + math.sin(k * 1.4) * 5, z + rng:NextNumber(-9, 9)), rgb(255, 226, 244), nil, 0.12)
		end
	end
	local spawn = Instance.new("SpawnLocation")
	spawn.Size = V(16, 1, 16)
	spawn.CFrame = C(0, 0.3, 205)
	spawn.Anchored = true
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Color = rgb(190, 160, 255)
	spawn.Material = Enum.Material.SmoothPlastic
	spawn.Parent = f
end

local function base(root, i)
	local side = if i % 2 == 1 then -1 else 1
	local z = 36 + math.floor((i - 1) / 2) * 47
	local pos = V(side * 62, 0, z)
	local cf = CFrame.lookAt(pos, V(0, 0, z))
	local color = HUES[(i - 1) % #HUES + 1]
	local m = Instance.new("Model")
	m.Name = "Base" .. i
	m.Parent = root
	local function at(x, y, zz)
		return cf * C(x, y, zz)
	end
	local pale = color:Lerp(Color3.new(1, 1, 1), 0.62)
	local wood, gold = rgb(122, 82, 108), rgb(255, 208, 96)
	local floor = part(m, { Name = "Floor", Size = V(42, 1, 56), CFrame = at(0, 0, 0), Color = pale, Material = Enum.Material.Fabric })
	deco(m, { Name = "Rug", Size = V(12, 0.3, 54), CFrame = at(0, 0.55, 0), Color = color, Material = Enum.Material.Fabric })
	for _, x in { -6.3, 6.3 } do
		deco(m, { Name = "RugTrim", Size = V(0.6, 0.36, 54), CFrame = at(x, 0.55, 0), Color = gold, Material = Enum.Material.Foil })
	end
	for _, x in { -20.5, 20.5 } do
		part(m, { Name = "Wall", Size = V(1.6, 7, 56), CFrame = at(x, 4, 0), Color = wood, Material = Enum.Material.Wood })
		deco(m, { Name = "Trim", Shape = CYL, Size = V(56, 2.6, 2.6), CFrame = at(x, 7.8, 0) * A(0, math.rad(90), 0), Color = color, Material = Enum.Material.Fabric })
		for _, zz in { -27, 27 } do -- colonnes de lit
			part(m, { Name = "Pillar", Shape = CYL, Size = V(16, 3, 3), CFrame = at(x, 8, zz) * A(0, 0, math.rad(90)), Color = wood, Material = Enum.Material.Wood })
			blob(m, "PillarRing", V(4.2, 1.2, 4.2), at(x, 3, zz), gold, Enum.Material.Foil)
			blob(m, "Knob", V(4.6, 4.6, 4.6), at(x, if zz < 0 then 21.6 else 17.5, zz), gold, Enum.Material.Foil)
		end
	end
	-- tête de lit capitonnée et gros oreillers : chaque base est un lit géant
	part(m, { Name = "Headboard", Size = V(40, 15, 2), CFrame = at(0, 7.5, 28), Color = wood, Material = Enum.Material.Wood })
	for x = -15, 15, 7.5 do
		blob(m, "Tuft", V(8.4, 13, 3), at(x, 8.5, 26.8), color:Lerp(Color3.new(0, 0, 0), 0.08), Enum.Material.Fabric)
		blob(m, "Button", V(1.2, 1.2, 0.8), at(x + 3.7, 9, 25.4), gold, Enum.Material.Foil)
	end
	for _, x in { -9.5, 9.5 } do
		blob(m, "Pillow", V(16, 9, 6), at(x, 5, 24.5) * A(math.rad(-20), 0, 0), Color3.new(1, 1, 1), Enum.Material.Fabric)
	end
	for i = 0, 8 do -- guirlande lumineuse
		local x = -18 + i * 4.5
		blob(m, "Bulb", V(1.1, 1.4, 1.1), at(x, 13.4 - math.sin(i / 8 * math.pi) * 1.6, -27.4), HUES[(i + 1) % #HUES + 1], Enum.Material.Neon)
	end
	local nameBoard = part(m, { Name = "NameBoard", Size = V(44, 6, 1.5), CFrame = at(0, 17, -27), Color = color:Lerp(Color3.new(0, 0, 0), 0.35) })
	deco(m, { Name = "BoardTrim", Size = V(46, 1.2, 2.2), CFrame = at(0, 20.4, -27), Color = gold, Material = Enum.Material.Foil })
	local shield = part(m, { Name = "Shield", Size = V(40, 14, 0.6), CFrame = at(0, 7.5, -27), Color = rgb(120, 220, 255), Material = Enum.Material.ForceField, Transparency = 1, CanCollide = false })
	glow(floor, color:Lerp(Color3.new(1, 1, 1), 0.4), 30, 0.7)
	local coin = deco(m, { Name = "CoinPad", Size = V(9, 0.5, 9), CFrame = at(0, 0.75, -20), Color = rgb(255, 208, 60), Material = Enum.Material.Neon })
	local lock = deco(m, { Name = "LockPad", Size = V(7, 0.5, 7), CFrame = at(0, 0.75, -8), Color = rgb(110, 190, 255), Material = Enum.Material.Neon })

	local function floating(p, name, text, c)
		local gui = Instance.new("BillboardGui")
		gui.Name = name
		gui.Size = UDim2.fromScale(11, 3)
		gui.StudsOffsetWorldSpace = V(0, 4, 0)
		gui.MaxDistance = 130
		gui.LightInfluence = 0
		gui.Adornee = p
		local t = Instance.new("TextLabel")
		t.Name = "Text"
		t.Size = UDim2.fromScale(1, 1)
		t.BackgroundTransparency = 1
		t.Font = Enum.Font.FredokaOne
		t.TextScaled = true
		t.Text = text
		t.TextColor3 = c
		t.TextStrokeTransparency = 0.2
		t.Parent = gui
		gui.Parent = p
		return t
	end

	local slots = {}
	for s = 1, Config.MaxSlots do
		local col = if s % 2 == 1 then -1 else 1
		local row = math.floor((s - 1) / 2)
		local scf = at(col * 13.5, 1, -20 + row * 7) * A(0, math.rad(col * 90), 0)
		-- chaque créature regarde l'allée centrale
		local pad = deco(m, { Name = "Slot" .. s, Shape = CYL, Size = V(0.8, 6, 6), CFrame = scf * C(0, -0.1, 0) * A(0, 0, math.rad(90)), Color = Color3.new(1, 1, 1), Transparency = 0.2 })
		deco(m, { Name = "SlotRing", Shape = CYL, Size = V(0.4, 6.8, 6.8), CFrame = scf * C(0, -0.25, 0) * A(0, 0, math.rad(90)), Color = color, Material = Enum.Material.Neon })
		slots[s] = { cf = scf * C(0, 0.3, 0), pad = pad }
	end
	Map.bases[i] = {
		index = i, model = m, cf = cf, floor = floor, shield = shield, slots = slots,
		coin = coin, lock = lock, color = color,
		coinText = floating(coin, "CoinLabel", "$0", rgb(255, 240, 140)),
		lockText = floating(lock, "LockLabel", "🔓", rgb(190, 230, 255)),
		nameText = sign(nameBoard, Enum.NormalId.Front, "…"),
		spawn = cf * C(0, 4, -34) * A(0, math.rad(side * -90), 0),
	}
end

local GROUND = {
	{ M.Grass, M.Rock, M.LeafyGrass }, { M.Sand, M.Sandstone, M.Sand }, { M.Snow, M.Glacier, M.Snow },
	{ M.Basalt, M.Basalt, M.CrackedLava }, { M.Slate, M.Slate, M.Limestone }, { M.Asphalt, M.Mud, M.Asphalt },
}

-- décors : chaque fonction pose un élément en (x, z), `s` = taille, `k` = numéro
local DECOR = {}
DECOR[1] = function(f, x, z, s, k)
	if k % 3 == 0 then
		part(f, { Name = "Stalk", Shape = CYL, Size = V(6 * s, 2 * s, 2 * s), CFrame = C(x, 3 * s, z) * A(0, 0, math.rad(90)), Color = rgb(255, 240, 224) })
		blob(f, "Cap", V(9 * s, 5 * s, 9 * s), C(x, 6.4 * s, z), rgb(244, 84, 104))
		for i = 0, 4 do
			blob(f, "Dot", V(1.7 * s, 1 * s, 1.7 * s), C(x + math.cos(i * 1.25) * 2.6 * s, 8.3 * s, z + math.sin(i * 1.25) * 2.6 * s), Color3.new(1, 1, 1))
		end
	elseif k % 3 == 1 then
		local c = HUES[k % #HUES + 1]
		for j = 0, 2 do
			local fx, fz, h = x + j * 2.6 - 2.6, z + (j % 2) * 2.4, 2.4 + j * 0.7
			deco(f, { Name = "Stem", Shape = CYL, Size = V(h, 0.35, 0.35), CFrame = C(fx, h / 2, fz) * A(0, 0, math.rad(90)), Color = rgb(70, 160, 84) })
			for i = 0, 4 do
				local t = i * 1.257
				blob(f, "Petal", V(1.3, 0.5, 1.3), C(fx + math.cos(t) * 0.85, h, fz + math.sin(t) * 0.85), c)
			end
			blob(f, "Heart", V(0.9, 0.8, 0.9), C(fx, h + 0.2, fz), rgb(255, 220, 90), M.Neon)
		end
	else
		tree(f, x, z, 0.8 * s, rgb(104, 196, 110))
	end
end
DECOR[2] = function(f, x, z, s, k)
	local c = HUES[k % #HUES + 1]
	if k % 3 == 0 then -- sucette
		part(f, { Name = "Stick", Shape = CYL, Size = V(10 * s, 0.9, 0.9), CFrame = C(x, 5 * s, z) * A(0, 0, math.rad(90)), Color = Color3.new(1, 1, 1) })
		for i = 0, 3 do
			local w = (8 - i * 2) * s
			deco(f, { Name = "Lolly", Shape = CYL, Size = V(1.4 + i * 0.25, w, w), CFrame = C(x, 12.5 * s, z) * A(0, math.rad(90), 0), Color = if i % 2 == 0 then c else Color3.new(1, 1, 1) })
		end
	elseif k % 3 == 1 then -- sucre d'orge
		for i = 0, 11 do
			local a = math.max(0, i - 7) * 0.72
			local px, py = if i < 8 then 0 else (1 - math.cos(a)) * 2, if i < 8 then i * 1.1 else 7.7 + math.sin(a) * 2
			blob(f, "Cane", V(1.8, 1.7, 1.8) * s, C(x + px * s, (py + 0.7) * s, z), if i % 2 == 0 then rgb(255, 76, 110) else Color3.new(1, 1, 1))
		end
	else -- cupcake
		part(f, { Name = "Cup", Shape = CYL, Size = V(4 * s, 6.4 * s, 6.4 * s), CFrame = C(x, 2 * s, z) * A(0, 0, math.rad(90)), Color = rgb(255, 196, 110) })
		for i = 0, 2 do
			blob(f, "Cream", V(8 - i * 2.2, 3, 8 - i * 2.2) * s, C(x, (4.6 + i * 1.7) * s, z), c:Lerp(Color3.new(1, 1, 1), 0.35 + i * 0.1))
		end
		blob(f, "Cherry", V(1.8, 1.8, 1.8) * s, C(x, 9.6 * s, z), rgb(244, 40, 80))
	end
end
local function crystal(f, x, z, s, color, lit)
	for i = 0, 4 do
		local t = i * 1.257
		local h = (if i == 0 then 13 else rng:NextNumber(5, 9)) * s
		local off = if i == 0 then 0 else 2 * s
		local cf = C(x + math.cos(t) * off, 0, z + math.sin(t) * off) * A(math.sin(t) * 0.35 * (if i == 0 then 0.2 else 1), t, -math.cos(t) * 0.35 * (if i == 0 then 0.2 else 1))
		local w = (if i == 0 then 2.8 else 1.9) * s
		local p = part(f, { Name = "Crystal", Size = V(w, h, w), CFrame = cf * C(0, h / 2 - 1, 0), Color = color:Lerp(Color3.new(1, 1, 1), i * 0.09), Material = if lit then M.Neon else M.Glass, Transparency = if lit then 0.1 else 0.15 })
		deco(f, { Name = "Tip", Size = V(w * 0.72, w * 0.72, w * 0.72), CFrame = cf * C(0, h - 1, 0) * A(math.rad(45), 0, math.rad(35)), Color = p.Color, Material = p.Material, Transparency = p.Transparency })
		if i == 0 and lit then
			glow(p, color, 24, 1.4)
		end
	end
end
DECOR[3] = function(f, x, z, s, k)
	if k % 3 == 0 then
		crystal(f, x, z, 0.8 * s, rgb(150, 214, 255), false)
	elseif k % 3 == 1 then -- sapin enneigé
		part(f, { Name = "Trunk", Shape = CYL, Size = V(4 * s, 1.6 * s, 1.6 * s), CFrame = C(x, 2 * s, z) * A(0, 0, math.rad(90)), Color = rgb(120, 84, 90), Material = M.Wood })
		for i = 0, 3 do
			local w = (9.5 - i * 2.2) * s
			blob(f, "Pine", V(w, 4 * s, w), C(x, (4 + i * 2.7) * s, z), rgb(70, 146, 150))
			blob(f, "Snow", V(w * 0.86, 2.4 * s, w * 0.86), C(x, (5 + i * 2.7) * s, z), rgb(246, 251, 255))
		end
	else -- bonhomme de neige
		for i = 0, 2 do
			local w = (6 - i * 1.5) * s
			blob(f, "Snow", V(w, w * 0.9, w), C(x, (2 + i * 3.4) * s, z), Color3.new(1, 1, 1))
		end
		blob(f, "Carrot", V(0.7, 0.7, 2.2) * s, C(x, 8.8 * s, z + 1.9 * s), rgb(255, 140, 50))
		blob(f, "Hat", V(3.6, 2.6, 3.6) * s, C(x, 10.6 * s, z), HUES[k % #HUES + 1], M.Fabric)
		for _, ex in { -0.6, 0.6 } do
			blob(f, "EyeDot", V(0.45, 0.5, 0.4) * s, C(x + ex * s, 9.6 * s, z + 1.2 * s), rgb(30, 24, 44))
		end
	end
end
DECOR[4] = function(f, x, z, s, k)
	if k % 2 == 0 then -- mare de lave
		local p = blob(f, "Lava", V(13 * s, 0.9, 10 * s), C(x, 0.1, z), rgb(255, 120, 30), M.Neon)
		glow(p, rgb(255, 110, 40), 30, 2)
		for i = 0, 7 do
			local t = i * 0.785
			blob(f, "Rim", V(3.4, 2, 3.4) * s, C(x + math.cos(t) * 6.6 * s, 0.2, z + math.sin(t) * 5.2 * s), rgb(70, 48, 58), M.Basalt)
		end
	else -- petit volcan
		for i = 0, 11 do
			local w = (15 - i * 0.95) * s
			blob(f, "Cone", V(w, 3.4 * s, w), C(x, (0.2 + i * 0.78) * s, z), rgb(62, 54, 74):Lerp(rgb(112, 60, 70), i / 14), M.Basalt)
		end
		for i = 0, 5 do -- coulées de lave
			blob(f, "Flow", V(1.3, 2.6, 1.1) * s, C(x + math.sin(i * 0.5) * 0.5 * s, (8.8 - i * 1.4) * s, z + (2.3 + i * 0.68) * s) * A(math.rad(-35), 0, 0), rgb(255, 120, 34), M.Neon)
		end
		local p = blob(f, "Crater", V(3, 1.6, 3) * s, C(x, 9.8 * s, z), rgb(255, 150, 40), M.Neon)
		glow(p, rgb(255, 120, 40), 26, 2)
		particles(p, rgb(255, 150, 60), 6, { SpreadAngle = Vector2.new(20, 20), Speed = NumberRange.new(4, 8) })
	end
end
DECOR[5] = function(f, x, z, s, k)
	crystal(f, x, z, s * rng:NextNumber(0.8, 1.25), if k % 3 == 0 then rgb(255, 120, 224) elseif k % 3 == 1 then rgb(84, 230, 236) else rgb(150, 124, 255), true)
end
DECOR[6] = function(f, x, z, s, k)
	local side = if x > 0 then 1 else -1
	if k % 2 == 0 then -- ronce géante recourbée
		for i = 0, 8 do
			local w = (3.4 - i * 0.33) * s
			blob(f, "Thorn", V(w, 3.4 * s, w), C(x - side * (1 - math.cos(i * 0.24)) * 9 * s, (1 + i * 2.3) * s, z) * A(0, 0, side * i * 0.17), rgb(38, 26, 70):Lerp(rgb(110, 50, 170), i * 0.1))
		end
		blob(f, "Star", V(2, 2, 2) * s, C(x - side * 13.5 * s, 21 * s, z), rgb(226, 100, 255), M.Neon)
	else -- champignon lumineux
		part(f, { Name = "Stalk", Shape = CYL, Size = V(8 * s, 1.6 * s, 1.6 * s), CFrame = C(x, 4 * s, z) * A(0, 0, math.rad(90)), Color = rgb(150, 120, 214) })
		local cap = blob(f, "Cap", V(10, 4.6, 10) * s, C(x, 8.4 * s, z), rgb(150, 60, 236))
		blob(f, "Gills", V(8.4, 1.6, 8.4) * s, C(x, 7 * s, z), rgb(236, 130, 255), M.Neon)
		glow(cap, rgb(216, 90, 255), 26, 1.8)
	end
end

local function zone(root, i, info)
	local L, W = Config.ZoneLength, Config.ValleyHalfWidth
	local z0 = -(i - 1) * L
	local zc = z0 - L / 2
	local mats = GROUND[i]
	local f = Instance.new("Folder")
	f.Name = "Zone" .. i
	f.Parent = root
	ground(V(W * 2 + 70, 16, L), V(0, -8, zc), mats[1])
	local gate = deco(f, { Name = "Gate", Size = V(W * 2, 0.3, 1.4), CFrame = C(0, 0.1, z0 - 1.5), Color = info.accent, Material = M.Neon })
	glow(gate, info.accent, 30, 1)
	-- panneau de zone
	local board = part(f, { Name = "ZoneSign", Size = V(24, 9, 1.2), CFrame = C(-W + 15, 14, z0 - 4) * A(0, math.rad(20), 0), Color = info.accent:Lerp(Color3.new(0, 0, 0), 0.5) })
	deco(f, { Name = "SignFrame", Size = V(26, 11, 0.9), CFrame = C(-W + 15, 14, z0 - 4) * A(0, math.rad(20), 0) * C(0, 0, -0.4), Color = rgb(255, 208, 96), Material = M.Foil })
	for _, sx in { -8, 8 } do
		part(f, { Name = "SignPost", Shape = CYL, Size = V(12, 1.4, 1.4), CFrame = C(-W + 15, 6, z0 - 4.8) * A(0, math.rad(20), 0) * C(sx, 0, 0) * A(0, 0, math.rad(90)), Color = rgb(120, 82, 100), Material = M.Wood })
	end
	sign(board, Enum.NormalId.Back, info.name .. "\n⚡ " .. info.minSpeed, Color3.new(1, 1, 1))
	-- falaises naturelles + mur invisible
	for _, side in { -1, 1 } do
		part(f, { Name = "Bound", Size = V(2, 90, L), CFrame = C(side * (W + 2), 40, zc), Transparency = 1 })
		for k = 0, 6 do
			local z = z0 - 8 - k * 22
			hill(V(side * rng:NextNumber(W + 24, W + 30), rng:NextNumber(2, 14), z), rng:NextNumber(20, 27), mats[2])
			hill(V(side * rng:NextNumber(W + 40, W + 54), rng:NextNumber(22, 44), z + 8), rng:NextNumber(24, 34), mats[2])
			hill(V(side * rng:NextNumber(W + 34, W + 50), rng:NextNumber(48, 62), z), rng:NextNumber(13, 20), mats[3])
			hill(V(side * rng:NextNumber(W + 8, W + 12), -3, z + 5), rng:NextNumber(7, 10), mats[3])
		end
	end
	for k = 1, 14 do
		local side = if k % 2 == 0 then 1 else -1
		DECOR[i](f, side * rng:NextNumber(40, W - 6), z0 - 13 - (k - 1) * (L - 24) / 13, rng:NextNumber(0.8, 1.15), k)
	end
	-- particules d'ambiance
	local air = deco(f, { Name = "Air", Size = V(W * 2, 30, L), CFrame = C(0, 18, zc), Transparency = 1 })
	if i == 3 then
		particles(air, Color3.new(1, 1, 1), 40, { Acceleration = V(0, -2, 0) })
	else
		particles(air, info.accent, 16)
	end
end

-- Les pièces dont le nom commence par "Body" ne bougent pas quand il respire.
local function giant(root)
	local z = -#Config.Zones * Config.ZoneLength
	local m = Instance.new("Model")
	m.Name = "Giant"
	m.Parent = root
	local skin, skin2 = rgb(142, 206, 164), rgb(108, 178, 138)
	local pj, pj2, fur = rgb(84, 92, 206), rgb(112, 126, 236), rgb(250, 246, 255)
	ground(V(460, 16, 300), V(0, -8, z - 150), M.Asphalt)
	part(m, { Name = "EndWall", Size = V(200, 90, 2), CFrame = C(0, 40, z - 2), Transparency = 1 })
	-- montagne de couverture étoilée
	blob(m, "BodyTorso", V(330, 230, 280), C(0, 14, z - 240), pj, M.Fabric)
	for _, s in { -1, 1 } do
		blob(m, "BodyShoulder", V(150, 120, 130), C(s * 108, 34, z - 130), pj2, M.Fabric)
		for i = 0, 3 do
			blob(m, "BodyArm", V(56, 44, 50), C(s * (112 - i * 22), 26 - i * 3, z - 78 + i * 13), pj2:Lerp(pj, (i % 2) * 0.6), M.Fabric)
		end
		for i = 0, 6 do -- poignets en fourrure
			local t = i / 7 * math.pi * 2
			blob(m, "BodyCuff", V(17, 17, 17), C(s * 41, 16 + math.sin(t) * 13, z - 27 + math.cos(t) * 13), fur, M.Fabric)
		end
		blob(m, "BodyHand", V(42, 26, 36), C(s * 21, 12, z - 22), skin)
		for i = 0, 3 do
			blob(m, "BodyFinger", V(9.5, 11, 22), C(s * (7 + i * 8.6), 6.5, z - 6 + i * 0.8), skin:Lerp(Color3.new(1, 1, 1), 0.08))
			blob(m, "BodyNail", V(6, 4, 6), C(s * (7 + i * 8.6), 9.4, z + 2 + i * 0.8), rgb(238, 250, 226))
		end
	end
	for i = 1, 16 do -- étoiles sur le pyjama
		local a, h = rng:NextNumber(-1.2, 1.2), rng:NextNumber(0.35, 0.8)
		local r = math.sqrt(1 - h * h)
		blob(m, "BodyStar", V(9, 9, 9), C(math.sin(a) * r * 165, 14 + h * 115, z - 240 + math.cos(a) * r * 140), rgb(255, 230, 130), M.Neon)
	end
	-- tête
	blob(m, "Head", V(150, 122, 112), C(0, 78, z - 82), skin)
	blob(m, "Jaw", V(126, 66, 98), C(0, 42, z - 78), skin)
	blob(m, "Mouth", V(30, 17, 12), C(0, 38, z - 31), rgb(84, 34, 62))
	blob(m, "Tongue", V(18, 7, 8), C(0, 33.5, z - 28), rgb(255, 120, 140))
	blob(m, "Tooth", V(6, 7, 4), C(6, 44, z - 26), Color3.new(1, 1, 1))
	blob(m, "Nose", V(42, 34, 36), C(0, 64, z - 21), rgb(255, 158, 146))
	blob(m, "NoseShine", V(12, 7, 5), C(-7, 73, z - 7), rgb(255, 220, 212))
	blob(m, "Bubble", V(24, 24, 24), C(17, 52, z - 4), rgb(190, 236, 255), M.Glass, 0.45)
	for _, s in { -1, 1 } do
		blob(m, "Ear", V(38, 48, 22), C(s * 78, 80, z - 84) * A(0, 0, math.rad(-s * 14)), skin2)
		blob(m, "EarIn", V(22, 30, 12), C(s * 79, 80, z - 75) * A(0, 0, math.rad(-s * 14)), rgb(255, 170, 170))
		blob(m, "Cheek", V(34, 21, 14), C(s * 49, 57, z - 41), rgb(255, 156, 160))
		blob(m, "Socket", V(47, 44, 20), C(s * 32, 88, z - 38), skin2)
		blob(m, "Eye", V(38, 36, 24), C(s * 32, 88, z - 35), Color3.new(1, 1, 1))
		blob(m, "Iris", V(21, 23, 9), C(s * 30, 87, z - 25), rgb(255, 184, 40), M.Neon)
		blob(m, "Pupil", V(10, 15, 6), C(s * 29.5, 87, z - 21.5), rgb(255, 40, 50), M.Neon)
		blob(m, "Lid", V(45, 42, 38), C(s * 32, 88, z - 36), skin)
		for i = -3, 3 do
			blob(m, "Lash", V(7.4, 2.6, 4), C(s * 32 + i * 5.4, 73.5 + math.abs(i) ^ 2 * 0.85, z - 20.5 - math.abs(i) ^ 2 * 0.75) * A(0, 0, math.rad(i * 15)), rgb(52, 60, 70))
		end
		for i = 0, 4 do -- gros sourcils
			blob(m, "Brow", V(14, 10, 10), C(s * (14 + i * 9), 112 + math.sin(i * 0.8) * 4, z - 32 - i * 1.6) * A(0, 0, math.rad(s * 10)), fur, M.Fabric)
		end
		for i = 0, 4 do -- moustache
			blob(m, "Mustache", V(17 - i * 1.8, 13 - i * 1.6, 13), C(s * (7 + i * 9), 49 - i * i * 0.5, z - 22 - i * 2.8), fur, M.Fabric)
		end
	end
	for row = 0, 2 do -- barbe
		for i = -5 + row, 5 - row do
			blob(m, "Beard", V(19, 18, 17), C(i * 11.5, 26 - row * 8 + math.abs(i) * 2.4, z - 33 - math.abs(i) * 3.4 + row * 2), fur:Lerp(rgb(214, 208, 240), row * 0.25 + (i % 2) * 0.12), M.Fabric)
		end
	end
	-- bonnet de nuit rayé
	for i = 0, 15 do
		local t = i / 16 * math.pi * 2
		blob(m, "HatFur", V(30, 24, 26), C(math.cos(t) * 62, 122 + math.sin(t) * 3, z - 82 + math.sin(t) * 46), fur, M.Fabric)
	end
	for i, h in { { 0, 134, 130, 50, 98 }, { 4, 149, 116, 44, 86 }, { 11, 163, 98, 40, 74 }, { 21, 175, 80, 36, 62 }, { 35, 184, 64, 32, 50 }, { 51, 187, 50, 30, 42 }, { 67, 182, 40, 28, 34 }, { 80, 171, 32, 27, 29 } } do
		blob(m, "Hat", V(h[3], h[4], h[5]), C(h[1], h[2], z - 82), if i % 2 == 0 then rgb(255, 214, 110) else pj, M.Fabric)
	end
	blob(m, "Pompom", V(38, 38, 38), C(92, 152, z - 80), fur, M.Fabric)
	-- grande lune derrière lui
	blob(m, "BodyMoon", V(210, 210, 60), C(-190, 250, z - 420), rgb(255, 240, 200), M.Neon)
end

function Map.build()
	local root = Instance.new("Folder")
	root.Name = "Map"
	lighting()
	plaza(root)
	local bases = Instance.new("Folder")
	bases.Name = "Bases"
	bases.Parent = root
	for i = 1, Config.BaseCount do
		base(bases, i)
	end
	for i, info in Config.Zones do
		zone(root, i, info)
	end
	giant(root)
	root.Parent = workspace
	for _, name in { "Spawned", "Displayed", "Carried" } do
		local f = Instance.new("Folder")
		f.Name = name
		f.Parent = workspace
	end
	return Map
end

function Map.zoneAt(pos)
	if pos.Z >= 0 or math.abs(pos.X) > Config.ValleyHalfWidth + 5 then
		return 0
	end
	return math.clamp(math.floor(-pos.Z / Config.ZoneLength) + 1, 1, #Config.Zones)
end

function Map.insideBase(b, pos)
	local p = b.cf:PointToObjectSpace(pos)
	return math.abs(p.X) < 21 and math.abs(p.Z) < 28 and pos.Y < 40
end

return Map
