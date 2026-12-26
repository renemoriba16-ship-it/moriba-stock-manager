-- Construit les créatures avec de simples Parts : aucun asset externe requis.
local Config = require(script.Parent.Config)
local Creatures = require(script.Parent.Creatures)

local Builder = {}

local function part(model, name, size, cf, color, shape, material)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	if shape then
		p.Shape = shape
	end
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = name == "Body"
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = model
	return p
end

-- Le modèle regarde vers -Z, posé sur y = 0.
function Builder.build(id, mut)
	local info = Creatures.ById[id]
	local model = Instance.new("Model")
	model.Name = info.name
	local main, accent = info.color, info.accent
	local mat = Enum.Material.SmoothPlastic
	local accentMat = if info.neon then Enum.Material.Neon else mat
	if mut then
		main = Config.Mutations[mut].color
		if mut == "Golden" then
			accent = Color3.fromRGB(255, 240, 170)
		elseif mut == "Diamond" then
			accent = Color3.fromRGB(240, 255, 255)
		else
			accent = Color3.fromRGB(110, 255, 160)
		end
		mat = if mut == "Golden" then Enum.Material.Foil else Enum.Material.Neon
	end
	local BALL, CYL = Enum.PartType.Ball, Enum.PartType.Cylinder
	local dark = Color3.fromRGB(35, 30, 48)
	local V, C, A = Vector3.new, CFrame.new, CFrame.Angles
	local round = info.shape == "Ball"

	local body = part(model, "Body", V(4, 4, 4), C(0, 2.5, 0), main, if round then BALL else nil, mat)
	model.PrimaryPart = body
	if not round then
		body.Size = V(3.8, 3.4, 3.6)
		part(model, "Belly", V(2.6, 2, 0.2), C(0, 1.9, -1.85), accent, nil, accentMat)
	else
		part(model, "Belly", V(2.6, 2.6, 2.6), C(0, 2, -0.85), accent, BALL, accentMat)
	end
	-- pieds
	for _, x in { -1, 1 } do
		part(model, "Foot", V(1.3, 0.8, 1.6), C(x, 0.4, -0.3), accent, nil, mat)
	end
	-- yeux endormis + joues + nez
	local fz = if round then -1.78 else -1.86
	for _, x in { -0.85, 0.85 } do
		part(model, "Eye", V(0.95, 0.95, 0.5), C(x, 3.2, fz), Color3.new(1, 1, 1), nil, Enum.Material.SmoothPlastic)
		part(model, "Pupil", V(0.5, 0.45, 0.2), C(x, 3, fz - 0.2), dark)
		part(model, "Lid", V(1.05, 0.5, 0.6), C(x, 3.5, fz), main, nil, mat)
		part(model, "Cheek", V(0.55, 0.35, 0.3), C(x * 1.55, 2.5, fz + 0.12), Color3.fromRGB(255, 140, 160))
	end
	part(model, "Mouth", V(0.6, 0.22, 0.3), C(0, 2.45, fz - 0.25), dark)

	if info.ears == "cat" then
		for _, x in { -1.2, 1.2 } do
			part(model, "Ear", V(1, 1, 0.6), C(x, 4.3, 0) * A(0, 0, math.rad(45)), main, nil, mat)
		end
	elseif info.ears == "bunny" then
		for _, x in { -0.8, 0.8 } do
			part(model, "Ear", V(0.8, 2.6, 0.5), C(x, 5.2, 0) * A(0, 0, math.rad(-x * 12)), main, nil, mat)
			part(model, "EarIn", V(0.4, 1.9, 0.2), C(x, 5.2, -0.25) * A(0, 0, math.rad(-x * 12)), accent, nil, mat)
		end
	elseif info.ears == "round" then
		for _, x in { -1.4, 1.4 } do
			part(model, "Ear", V(1.4, 1.4, 1.4), C(x, 4.2, 0), main, BALL, mat)
		end
	end
	if info.fluff then
		for i = 1, 7 do
			local a = i / 7 * math.pi * 2
			part(model, "Fluff", V(1.7, 1.7, 1.7), C(math.cos(a) * 1.5, 4.1 + (i % 2) * 0.3, math.sin(a) * 1.1 + 0.4), if mut then main else Color3.fromRGB(255, 255, 255), BALL, mat)
		end
	end
	if info.horn then
		for i = 0, 3 do
			local s = 0.8 - i * 0.18
			part(model, "Horn", V(s, 0.6, s), C(0, 4.5 + i * 0.5, -0.8), if i % 2 == 0 then accent else Color3.fromRGB(255, 230, 120), nil, Enum.Material.Neon)
		end
	end
	if info.horns then
		for _, x in { -1, 1 } do
			part(model, "Horn", V(1.2, 0.6, 0.6), C(x * 2.1, 4, 0), accent, nil, accentMat)
			part(model, "Horn", V(0.5, 1.3, 0.5), C(x * 2.6, 4.6, 0), accent, nil, accentMat)
		end
	end
	if info.antenna then
		for _, x in { -0.7, 0.7 } do
			part(model, "Stem", V(0.2, 1.4, 0.2), C(x, 5, 0), dark)
			part(model, "Tip", V(0.7, 0.7, 0.7), C(x, 5.8, 0), accent, BALL, Enum.Material.Neon)
		end
	end
	if info.spikes then
		for i = -1, 1 do
			part(model, "Spike", V(0.9, 0.9, 0.9), C(0, 4.4 - math.abs(i) * 0.2, i * 1.1 + 0.3) * A(math.rad(45), 0, math.rad(45)), accent, nil, accentMat)
		end
	end
	if info.wings then
		for _, x in { -1, 1 } do
			part(model, "Wing", V(2.6, 1.8, 0.35), C(x * 2.9, 3.2, 0.7) * A(0, math.rad(x * -20), math.rad(x * 25)), accent, nil, accentMat)
		end
	end
	if info.tail then
		part(model, "Tail", V(0.8, 0.8, 1.8), C(0, 1.8, 2.4) * A(math.rad(25), 0, 0), main, nil, mat)
		part(model, "TailTip", V(1.1, 1.1, 1.1), C(0, 2.3, 3.3), accent, BALL, accentMat)
	end
	if info.crown then
		local gold = Color3.fromRGB(255, 200, 40)
		part(model, "Crown", V(1.8, 0.6, 1.8), C(0, 4.7, 0), gold, nil, Enum.Material.Foil)
		for _, o in { { -0.7, -0.7 }, { 0.7, -0.7 }, { -0.7, 0.7 }, { 0.7, 0.7 } } do
			part(model, "CrownTip", V(0.4, 0.7, 0.4), C(o[1], 5.2, o[2]), gold, nil, Enum.Material.Foil)
		end
	end
	if info.halo then
		part(model, "Halo", V(0.25, 3, 3), C(0, 6.4, 0) * A(0, 0, math.rad(90)), Color3.fromRGB(255, 244, 170), CYL, Enum.Material.Neon).Transparency = 0.25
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
	gui.StudsOffsetWorldSpace = Vector3.new(0, 5.4, 0)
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
