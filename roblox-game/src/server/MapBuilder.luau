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
	Lighting.ClockTime = 17.4
	Lighting.Brightness = 2.4
	Lighting.Ambient = rgb(126, 112, 160)
	Lighting.OutdoorAmbient = rgb(150, 136, 180)
	Lighting.GlobalShadows = true
	local atm = Instance.new("Atmosphere")
	atm.Density = 0.22
	atm.Color = rgb(255, 205, 225)
	atm.Decay = rgb(150, 110, 190)
	atm.Haze = 1.2
	atm.Parent = Lighting
	local bloom = Instance.new("BloomEffect")
	bloom.Intensity = 0.4
	bloom.Threshold = 1.6
	bloom.Parent = Lighting
end

local function plaza(root)
	local f = Instance.new("Folder")
	f.Name = "Plaza"
	f.Parent = root
	part(f, { Name = "Grass", Size = V(260, 8, 260), CFrame = C(0, -4, 125), Color = rgb(136, 214, 128), Material = Enum.Material.Grass })
	part(f, { Name = "Path", Size = V(44, 0.4, 230), CFrame = C(0, 0, 113), Color = rgb(255, 236, 205) })
	for z = 10, 220, 14 do
		deco(f, { Name = "Tile", Size = V(40, 0.1, 6), CFrame = C(0, 0.22, z), Color = rgb(255, 224, 184) })
	end
	-- ligne de sécurité
	part(f, { Name = "SafeLine", Size = V(Config.ValleyHalfWidth * 2, 0.5, 5), CFrame = C(0, 0.05, 2), Color = rgb(90, 255, 150), Material = Enum.Material.Neon })
	local arch = part(f, { Name = "Arch", Size = V(76, 11, 2), CFrame = C(0, 25, 4), Color = rgb(94, 72, 160) })
	for _, x in { -36, 36 } do
		part(f, { Name = "Post", Size = V(5, 26, 5), CFrame = C(x, 13, 4), Color = rgb(122, 96, 196) })
		deco(f, { Name = "Lamp", Shape = BALL, Size = V(7, 7, 7), CFrame = C(x, 33, 4), Color = rgb(255, 230, 140), Material = Enum.Material.Neon })
	end
	sign(arch, Enum.NormalId.Back, "🤫 SHHH… DON'T WAKE THE GIANT!", rgb(255, 240, 170))
	sign(arch, Enum.NormalId.Front, "✅ SAFE ZONE", rgb(150, 255, 180))
	-- limites
	for _, w in { { V(2, 60, 260), C(-130, 30, 125) }, { V(2, 60, 260), C(130, 30, 125) }, { V(260, 60, 2), C(0, 30, 255) }, { V(70, 60, 2), C(-95, 30, -1) }, { V(70, 60, 2), C(95, 30, -1) } } do
		part(f, { Name = "Bound", Size = w[1], CFrame = w[2], Transparency = 1 })
	end
	-- arbres-nuages
	for _, p in { { -118, 14 }, { 118, 14 }, { -118, 200 }, { 118, 200 }, { -70, 236 }, { 70, 236 }, { -100, 232 }, { 100, 232 }, { -40, 240 }, { 40, 240 } } do
		part(f, { Name = "Trunk", Size = V(3, 12, 3), CFrame = C(p[1], 6, p[2]), Color = rgb(150, 104, 84) })
		for i = 1, 4 do
			local s = rng:NextNumber(8, 12)
			deco(f, { Name = "Leaf", Shape = BALL, Size = V(s, s, s), CFrame = C(p[1] + rng:NextNumber(-4, 4), 13 + i * 1.5, p[2] + rng:NextNumber(-4, 4)), Color = if i % 2 == 0 then rgb(255, 178, 214) else rgb(255, 204, 228) })
		end
	end
	-- classement mondial
	local board = part(f, { Name = "Leaderboard", Size = V(34, 26, 2), CFrame = C(0, 17, 232), Color = rgb(58, 44, 104) })
	part(f, { Name = "BoardBase", Size = V(38, 4, 6), CFrame = C(0, 2, 232), Color = rgb(122, 96, 196) })
	Map.boardText = sign(board, Enum.NormalId.Front, "🏆 TOP EARNERS", rgb(255, 236, 160))
	Map.boardText.TextYAlignment = Enum.TextYAlignment.Top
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

local HUES = { rgb(255, 128, 128), rgb(255, 178, 92), rgb(250, 220, 96), rgb(130, 220, 130), rgb(100, 214, 220), rgb(110, 160, 255), rgb(182, 134, 255), rgb(255, 140, 210) }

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
	local floor = part(m, { Name = "Floor", Size = V(42, 1, 56), CFrame = at(0, 0, 0), Color = color:Lerp(Color3.new(1, 1, 1), 0.6) })
	deco(m, { Name = "Rug", Size = V(13, 0.2, 54), CFrame = at(0, 0.55, 0), Color = color })
	for _, x in { -20.5, 20.5 } do
		part(m, { Name = "Wall", Size = V(1.5, 9, 56), CFrame = at(x, 5, 0), Color = color })
		deco(m, { Name = "Trim", Size = V(2.2, 1, 56.4), CFrame = at(x, 9.8, 0), Color = Color3.new(1, 1, 1) })
		part(m, { Name = "Pillar", Size = V(3, 15, 3), CFrame = at(x, 7.5, -27), Color = Color3.new(1, 1, 1) })
	end
	-- tête de lit : chaque base est un grand lit
	part(m, { Name = "Headboard", Size = V(42, 15, 2), CFrame = at(0, 7.5, 28), Color = color:Lerp(Color3.new(0, 0, 0), 0.15) })
	for _, x in { -9, 9 } do
		deco(m, { Name = "Pillow", Size = V(14, 7, 3), CFrame = at(x, 9, 26) * A(math.rad(-14), 0, 0), Color = Color3.new(1, 1, 1) })
	end
	local nameBoard = part(m, { Name = "NameBoard", Size = V(44, 6, 1.5), CFrame = at(0, 17, -27), Color = color:Lerp(Color3.new(0, 0, 0), 0.35) })
	local shield = part(m, { Name = "Shield", Size = V(40, 14, 0.6), CFrame = at(0, 7.5, -27), Color = rgb(120, 220, 255), Material = Enum.Material.ForceField, Transparency = 1, CanCollide = false })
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
		local pad = deco(m, { Name = "Slot" .. s, Size = V(5.6, 0.8, 5.6), CFrame = scf * C(0, -0.1, 0), Color = Color3.new(1, 1, 1), Transparency = 0.2 })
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

local function zone(root, i, info)
	local L, W = Config.ZoneLength, Config.ValleyHalfWidth
	local z0 = -(i - 1) * L
	local zc = z0 - L / 2
	local f = Instance.new("Folder")
	f.Name = "Zone" .. i
	f.Parent = root
	part(f, { Name = "Ground", Size = V(W * 2, 8, L), CFrame = C(0, -4, zc), Color = info.ground })
	deco(f, { Name = "Gate", Size = V(W * 2, 0.3, 2.5), CFrame = C(0, 0.1, z0 - 1.5), Color = info.accent, Material = Enum.Material.Neon })
	-- panneaux de zone
	local board = part(f, { Name = "ZoneSign", Size = V(26, 9, 1.2), CFrame = C(-W + 15, 14, z0 - 4) * A(0, math.rad(20), 0), Color = info.accent:Lerp(Color3.new(0, 0, 0), 0.45) })
	part(f, { Name = "SignPost", Size = V(1.5, 10, 1.5), CFrame = C(-W + 15, 5, z0 - 4.5), Color = rgb(120, 92, 82) })
	sign(board, Enum.NormalId.Back, info.name .. "\n⚡ " .. info.minSpeed, Color3.new(1, 1, 1))
	-- falaises
	for _, side in { -1, 1 } do
		part(f, { Name = "Cliff", Size = V(24, 50, L), CFrame = C(side * (W + 12), 17, zc), Color = info.accent:Lerp(info.ground, 0.4) })
		part(f, { Name = "CliffTop", Size = V(28, 5, L), CFrame = C(side * (W + 13), 43, zc), Color = info.ground })
		for k = 0, 4 do
			local s = rng:NextNumber(12, 24)
			part(f, { Name = "Rock", Size = V(s * 0.5, s * 1.6, s), CFrame = C(side * (W + 1), s * 0.5, z0 - 15 - k * 30) * A(0, rng:NextNumber(-0.4, 0.4), 0), Color = info.accent:Lerp(info.ground, rng:NextNumber(0.2, 0.7)) })
		end
	end
	-- décor propre à chaque zone, hors du chemin central
	for k = 1, 14 do
		local side = if k % 2 == 0 then 1 else -1
		local x = side * rng:NextNumber(36, W - 6)
		local z = z0 - 10 - (k - 1) * (L - 20) / 13
		if i == 1 then
			deco(f, { Name = "Stem", Size = V(0.5, 3, 0.5), CFrame = C(x, 1.5, z), Color = rgb(70, 160, 80) })
			deco(f, { Name = "Flower", Shape = BALL, Size = V(2.4, 2.4, 2.4), CFrame = C(x, 3.6, z), Color = HUES[k % #HUES + 1] })
		elseif i == 2 then
			part(f, { Name = "Stick", Size = V(0.9, 9, 0.9), CFrame = C(x, 4.5, z), Color = Color3.new(1, 1, 1) })
			deco(f, { Name = "Lolly", Shape = CYL, Size = V(1.4, 7, 7), CFrame = C(x, 11, z) * A(0, math.rad(90), 0), Color = HUES[k % #HUES + 1] })
		elseif i == 3 then
			local h = rng:NextNumber(6, 15)
			part(f, { Name = "Ice", Size = V(4, h, 4), CFrame = C(x, h / 2 - 1, z) * A(rng:NextNumber(-0.25, 0.25), rng:NextNumber(0, 3), 0), Color = rgb(170, 226, 255), Material = Enum.Material.Ice, Transparency = 0.2 })
		elseif i == 4 then
			local s = rng:NextNumber(8, 14)
			deco(f, { Name = "Lava", Shape = CYL, Size = V(0.5, s, s), CFrame = C(x, 0.1, z) * A(0, 0, math.rad(90)), Color = rgb(255, 110, 30), Material = Enum.Material.Neon })
			part(f, { Name = "Basalt", Size = V(4, 6, 4), CFrame = C(x + side * 5, 2, z) * A(0.2, k, 0.1), Color = rgb(52, 36, 42) })
		elseif i == 5 then
			local h = rng:NextNumber(7, 16)
			part(f, { Name = "Crystal", Size = V(2.6, h, 2.6), CFrame = C(x, h / 2 - 1, z) * A(rng:NextNumber(-0.4, 0.4), k, rng:NextNumber(-0.4, 0.4)), Color = if k % 3 == 0 then rgb(255, 140, 230) else info.accent, Material = Enum.Material.Neon, Transparency = 0.15 })
		else
			local h = rng:NextNumber(10, 22)
			part(f, { Name = "Thorn", Size = V(2, h, 2), CFrame = C(x, h / 2 - 1, z) * A(rng:NextNumber(-0.3, 0.3), k, side * 0.3), Color = rgb(24, 18, 46) })
			deco(f, { Name = "Star", Shape = BALL, Size = V(1.6, 1.6, 1.6), CFrame = C(x, h + 3, z), Color = info.accent, Material = Enum.Material.Neon })
		end
	end
end

local function giant(root)
	local z = -#Config.Zones * Config.ZoneLength
	local m = Instance.new("Model")
	m.Name = "Giant"
	m.Parent = root
	local skin, skin2 = rgb(150, 206, 160), rgb(118, 176, 132)
	local pj, pj2 = rgb(96, 112, 214), rgb(240, 240, 255)
	part(m, { Name = "BackGround", Size = V(400, 8, 260), CFrame = C(0, -4.1, z - 130), Color = rgb(64, 50, 110) })
	part(m, { Name = "EndWall", Size = V(200, 80, 2), CFrame = C(0, 40, z - 2), Transparency = 1 })
	-- il est allongé sur le ventre, la tête posée sur les bras, face à la vallée
	deco(m, { Name = "Torso", Shape = BALL, Size = V(230, 230, 230), CFrame = C(0, 10, z - 210), Color = pj })
	for i = -2, 2 do
		deco(m, { Name = "Button", Shape = BALL, Size = V(16, 16, 16), CFrame = C(i * 34, 122 - math.abs(i) * 14, z - 172), Color = pj2 })
	end
	for _, s in { -1, 1 } do
		deco(m, { Name = "Arm", Size = V(110, 34, 38), CFrame = C(s * 62, 15, z - 42) * A(0, math.rad(s * 12), 0), Color = pj })
		deco(m, { Name = "Cuff", Size = V(10, 38, 42), CFrame = C(s * 26, 16, z - 34) * A(0, math.rad(s * 12), 0), Color = pj2 })
		deco(m, { Name = "Ear", Shape = BALL, Size = V(40, 40, 40), CFrame = C(s * 68, 82, z - 72), Color = skin2 })
	end
	deco(m, { Name = "Hands", Size = V(50, 24, 34), CFrame = C(0, 12, z - 28), Color = skin })
	deco(m, { Name = "Head", Size = V(126, 92, 84), CFrame = C(0, 74, z - 74), Color = skin })
	deco(m, { Name = "Jaw", Size = V(112, 22, 80), CFrame = C(0, 30, z - 70), Color = skin })
	deco(m, { Name = "Mouth", Size = V(40, 7, 3), CFrame = C(0, 38, z - 30.5), Color = rgb(70, 36, 56) })
	deco(m, { Name = "Tooth", Size = V(7, 8, 3), CFrame = C(11, 40, z - 29.5), Color = Color3.new(1, 1, 1) })
	deco(m, { Name = "Nose", Shape = BALL, Size = V(30, 30, 30), CFrame = C(0, 62, z - 28), Color = rgb(240, 150, 140) })
	for _, s in { -1, 1 } do
		deco(m, { Name = "Cheek", Size = V(20, 9, 2), CFrame = C(s * 46, 54, z - 31.5), Color = rgb(240, 160, 160) })
		deco(m, { Name = "Eye", Size = V(34, 26, 3), CFrame = C(s * 32, 88, z - 31), Color = Color3.new(1, 1, 1), Material = Enum.Material.Neon })
		deco(m, { Name = "Pupil", Size = V(13, 17, 2), CFrame = C(s * 30, 86, z - 29), Color = rgb(255, 40, 50), Material = Enum.Material.Neon })
		deco(m, { Name = "Lid", Size = V(37, 29, 7), CFrame = C(s * 32, 88, z - 30), Color = skin2 })
		deco(m, { Name = "Lash", Size = V(38, 3.5, 8), CFrame = C(s * 32, 75, z - 30), Color = rgb(48, 60, 56) })
		deco(m, { Name = "Brow", Size = V(38, 7, 7), CFrame = C(s * 33, 108, z - 29) * A(0, 0, math.rad(s * 8)), Color = rgb(70, 88, 78) })
	end
	-- bonnet de nuit
	deco(m, { Name = "HatRim", Size = V(136, 18, 94), CFrame = C(0, 124, z - 74), Color = pj2 })
	deco(m, { Name = "Hat1", Size = V(112, 26, 78), CFrame = C(6, 144, z - 74) * A(0, 0, math.rad(-6)), Color = pj })
	deco(m, { Name = "Hat2", Size = V(80, 26, 60), CFrame = C(24, 164, z - 74) * A(0, 0, math.rad(-18)), Color = pj })
	deco(m, { Name = "Hat3", Size = V(56, 22, 40), CFrame = C(58, 172, z - 74) * A(0, 0, math.rad(-38)), Color = pj })
	deco(m, { Name = "Pompom", Shape = BALL, Size = V(34, 34, 34), CFrame = C(90, 152, z - 72), Color = pj2 })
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
