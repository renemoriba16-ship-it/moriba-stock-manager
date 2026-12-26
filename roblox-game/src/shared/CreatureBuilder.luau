-- Construit les créatures avec de simples Parts : aucun asset externe requis.
local Config = require(script.Parent.Config)
local Creatures = require(script.Parent.Creatures)

local Builder = {}

local WHITE, DARK = Color3.new(1, 1, 1), Color3.fromRGB(38, 28, 56)
local V, C, A = Vector3.new, CFrame.new, CFrame.Angles
local rad = math.rad

-- Pièce ronde (ellipsoïde) par défaut ; kind = "Box" ou "Cylinder" pour les autres.
local function part(model, name, size, cf, color, material, kind)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = name == "Body" or name == "Head"
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if kind == "Cylinder" then
		p.Shape = Enum.PartType.Cylinder
	elseif kind ~= "Box" then
		local mesh = Instance.new("SpecialMesh")
		mesh.MeshType = Enum.MeshType.Sphere
		mesh.Parent = p
	end
	p.Parent = model
	return p
end

-- Le modèle regarde vers -Z, posé sur y = 0 ; le centre du corps est toujours à y = 2.5.
function Builder.build(id, mut)
	local info = Creatures.ById[id]
	local model = Instance.new("Model")
	model.Name = info.name
	local NEON, GOLD = Enum.Material.Neon, Color3.fromRGB(255, 200, 50)
	local main, accent = info.color, info.accent
	local mat = Enum.Material.SmoothPlastic
	if mut then
		main = Config.Mutations[mut].color
		accent = if mut == "Golden" then Color3.fromRGB(255, 244, 190) elseif mut == "Diamond" then Color3.fromRGB(240, 255, 255) else Color3.fromRGB(110, 255, 160)
		mat = if mut == "Golden" then Enum.Material.Foil elseif mut == "Diamond" then Enum.Material.Glass else mat
	end
	local glow = if info.neon or mut == "Rainbow" then NEON else mat
	local light, shade = main:Lerp(WHITE, 0.28), main:Lerp(DARK, 0.28)
	local round = info.shape == "Ball"

	-- corps : boule, ou « haricot » avec une grosse tête
	local body, face, top
	if round then
		body = part(model, "Body", V(4.4, 4.1, 4.1), C(0, 2.5, 0), main, mat)
		part(model, "Belly", V(3.3, 2.9, 2), C(0, 2, -1.25), accent, mat)
		face, top = { y = 2.5, x = 2.2, h = 2.05, z = 2.05 }, 4.5
	else
		body = part(model, "Body", V(3.5, 4.3, 3.2), C(0, 2.5, 0.2), main, mat)
		part(model, "Head", V(4.4, 3.6, 3.7), C(0, 3.75, 0), main, mat)
		part(model, "Belly", V(2.5, 2.3, 1.6), C(0, 1.6, -0.85), accent, mat)
		face, top = { y = 3.75, x = 2.2, h = 1.8, z = 1.85 }, 5.5
	end
	model.PrimaryPart = body
	-- profondeur de la surface du visage au point (x, y)
	local function surf(x, y)
		return -face.z * math.sqrt(math.max(0.05, 1 - (x / face.x) ^ 2 - ((y - face.y) / face.h) ^ 2))
	end

	for _, x in { -1, 1 } do
		part(model, "Foot", V(1.4, 0.9, 1.8), C(x * 0.95, 0.42, -0.45), shade, mat)
		part(model, "Arm", V(0.85, 1.5, 0.95), C(x * (if round then 2.1 else 1.75), 1.95, -0.35) * A(rad(-15), 0, rad(x * 28)), light, mat)
	end
	-- grands yeux endormis
	local ey = face.y + 0.3
	local iris = if mut then main:Lerp(DARK, 0.35) else accent:Lerp(main, 0.45):Lerp(DARK, 0.25)
	for _, x in { -0.88, 0.88 } do
		local z = surf(x, ey)
		part(model, "Eye", V(1.25, 1.4, 0.8), C(x, ey, z + 0.08), WHITE)
		part(model, "Iris", V(0.86, 1, 0.4), C(x * 0.95, ey - 0.12, z - 0.24), iris)
		part(model, "Pupil", V(0.52, 0.66, 0.3), C(x * 0.94, ey - 0.12, z - 0.36), DARK)
		part(model, "Shine", V(0.24, 0.26, 0.14), C(x * 0.94 - 0.16, ey + 0.05, z - 0.49), WHITE, NEON)
		part(model, "Lid", V(1.42, 1.2, 1.1), C(x, ey + 0.52, z + 0.06) * A(rad(-12), 0, rad(-x * 7)), shade, mat)
		part(model, "Cheek", V(0.72, 0.42, 0.3), C(x * 1.62, ey - 0.88, surf(x * 1.62, ey - 0.88)), Color3.fromRGB(255, 132, 158))
	end
	part(model, "Nose", V(0.46, 0.32, 0.36), C(0, ey - 0.5, surf(0, ey - 0.5) - 0.12), DARK)
	for _, x in { -0.17, 0.17 } do
		part(model, "Mouth", V(0.38, 0.16, 0.16), C(x, ey - 0.86, surf(x, ey - 0.86) - 0.07) * A(0, 0, rad(x * 110)), DARK)
	end

	if info.ears == "cat" then
		for _, x in { -1, 1 } do
			part(model, "Ear", V(1.15, 1.9, 0.75), C(x * 1.35, top - 0.05, 0.1) * A(0, 0, rad(-x * 24)), main, mat)
			part(model, "EarIn", V(0.66, 1.2, 0.4), C(x * 1.35, top, -0.2) * A(0, 0, rad(-x * 24)), Color3.fromRGB(255, 160, 184), mat)
		end
	elseif info.ears == "bunny" then
		for _, x in { -1, 1 } do
			part(model, "Ear", V(1, 3.4, 0.8), C(x * 0.95, top + 1.1, 0.2) * A(rad(8), 0, rad(-x * 14)), main, mat)
			part(model, "EarIn", V(0.55, 2.5, 0.4), C(x * 0.95, top + 1.1, -0.1) * A(rad(8), 0, rad(-x * 14)), Color3.fromRGB(255, 170, 192), mat)
		end
	elseif info.ears == "round" then
		for _, x in { -1, 1 } do
			part(model, "Ear", V(1.5, 1.5, 0.95), C(x * 1.6, top - 0.35, 0.15), main, mat)
			part(model, "EarIn", V(0.9, 0.9, 0.5), C(x * 1.6, top - 0.35, -0.2), accent, mat)
		end
	end
	if info.fluff then
		local wool = if mut then light else WHITE
		for i = 1, 9 do
			local t = i / 9 * math.pi * 2
			part(model, "Fluff", V(1.5, 1.25, 1.5), C(math.cos(t) * 1.25, top - 0.1 + (i % 2) * 0.22, math.sin(t) * 1.05 + 0.35), wool, mat)
		end
		part(model, "Fluff", V(2, 1.4, 1.9), C(0, top + 0.4, 0.35), wool, mat)
	end
	if info.horn then
		for i = 0, 4 do
			local w = 0.82 - i * 0.14
			part(model, "Horn", V(w, 0.62, w), C(0, top - 0.05 + i * 0.4, -0.75 - i * 0.1), if i % 2 == 0 then GOLD else accent, NEON)
		end
		for i = 0, 3 do -- crinière
			part(model, "Mane", V(0.9, 1.1, 1.1), C(0, top - i * 0.75, 0.9 + math.sin(i + 0.5) * 0.7), if i % 2 == 0 then accent else Color3.fromRGB(150, 214, 255), mat)
		end
	end
	if info.horns then
		for _, x in { -1, 1 } do
			for i = 0, 4 do
				local w = 0.85 - i * 0.14
				part(model, "Horn", V(w, w * 1.15, w), C(x * (1.55 + math.sin(i * 0.5) * 0.85), top - 0.6 + i * 0.36, 0.1 - i * 0.05), accent:Lerp(WHITE, i * 0.12), glow)
			end
		end
	end
	if info.antenna then
		for _, x in { -1, 1 } do
			for i = 0, 3 do
				part(model, "Stem", V(0.24, 0.6, 0.24), C(x * (0.5 + i * 0.16), top + 0.05 + i * 0.4, 0) * A(0, 0, rad(-x * 20)), shade)
			end
			part(model, "Tip", V(0.85, 0.85, 0.85), C(x * 1.15, top + 1.7, 0), accent, NEON)
		end
	end
	if info.spikes then
		for i = 0, 4 do
			local t = rad(-25 + i * 34)
			part(model, "Spike", V(0.62, 1.7 - math.abs(i - 1.5) * 0.2, 0.62), C(0, face.y + math.cos(t) * (face.h + 0.3), math.sin(t) * (face.z + 0.3)) * A(t, 0, 0), accent, glow)
		end
	end
	if info.wings then
		for _, x in { -1, 1 } do
			for i = 0, 3 do
				part(model, "Wing", V(2.9 - i * 0.45, 0.95, 0.42), C(x * (3 - i * 0.22), 3.9 - i * 0.55, 0.95) * A(0, rad(-x * 18), rad(x * (34 - i * 20))), accent:Lerp(main, i * 0.14), glow)
			end
		end
	end
	if info.tail then
		for i = 0, 3 do
			local w = 1.15 - i * 0.16
			part(model, "Tail", V(w, w, 1.2), C(0, 1.2 + i * i * 0.17, 1.8 + i * 0.55) * A(rad(i * 14), 0, 0), main, mat)
		end
		part(model, "TailTip", V(1.35, 1.35, 1.35), C(0, 3, 3.8), accent, glow)
	end
	if info.crown then
		part(model, "Crown", V(0.55, 1.9, 1.9), C(0, top + 0.15, 0) * A(0, 0, rad(90)), GOLD, Enum.Material.Foil, "Cylinder")
		for i = 0, 5 do
			local t = i / 6 * math.pi * 2
			part(model, "CrownTip", V(0.36, 0.95, 0.36), C(math.cos(t) * 0.8, top + 0.6, math.sin(t) * 0.8), GOLD, Enum.Material.Foil)
			part(model, "Gem", V(0.32, 0.32, 0.32), C(math.cos(t) * 0.8, top + 1.1, math.sin(t) * 0.8), if i % 2 == 0 then Color3.fromRGB(255, 70, 110) else Color3.fromRGB(90, 220, 255), NEON)
		end
	end
	if info.halo then
		for i = 0, 11 do
			local t = i / 12 * math.pi * 2
			part(model, "Halo", V(0.42, 0.34, 1.05), C(math.cos(t) * 1.7, top + 2, math.sin(t) * 1.7) * A(0, -t, 0), Color3.fromRGB(255, 240, 150), NEON)
		end
	end
	return model
end

function Builder.scale(info)
	return if info.zone == 0 then 1.15 else 0.8 + info.zone * 0.07 + (if info.rarity == "Secret" then 0.35 else 0)
end

-- Étiquette flottante : nom, rareté, revenu
function Builder.label(model, id, mut, incomeText)
	local info = Creatures.ById[id]
	local rarity = Creatures.Rarities[info.rarity]
	local gui = Instance.new("BillboardGui")
	gui.Name = "Label"
	gui.Size = UDim2.fromScale(8, 3.2)
	gui.StudsOffsetWorldSpace = Vector3.new(0, 6.8, 0)
	gui.MaxDistance = 110
	gui.LightInfluence = 0
	local lines = {
		{ if mut then string.upper(mut) .. " " .. info.name else info.name, if mut then Config.Mutations[mut].color else Color3.new(1, 1, 1) },
		{ info.rarity, rarity.color },
		{ "$" .. incomeText .. "/s", Color3.fromRGB(120, 255, 130) },
	}
	for i, l in lines do
		local t = Instance.new("TextLabel")
		t.Name = "Line" .. i
		t.BackgroundTransparency = 1
		t.Size = UDim2.fromScale(1, 0.33)
		t.Position = UDim2.fromScale(0, (i - 1) * 0.33)
		t.Font = Enum.Font.FredokaOne
		t.TextScaled = true
		t.Text = l[1]
		t.TextColor3 = l[2]
		t.TextStrokeTransparency = 0.2
		t.Parent = gui
	end
	gui.Adornee = model.PrimaryPart
	gui.Parent = model
	return gui
end

return Builder
