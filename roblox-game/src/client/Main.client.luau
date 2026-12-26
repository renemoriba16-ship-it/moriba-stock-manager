-- Client : interface, effets, bulles de rêve, tutoriel.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local MarketplaceService = game:GetService("MarketplaceService")
local SocialService = game:GetService("SocialService")
local SoundService = game:GetService("SoundService")

if not game:IsLoaded() then
	game.Loaded:Wait()
end
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Creatures = require(Shared.Creatures)
local Economy = require(Shared.Economy)
local Locale = require(Shared.Locale)
local Builder = require(Shared.CreatureBuilder)
local UI = require(script.Parent.UI)
local new, C = UI.new, UI.Colors

local player = Players.LocalPlayer
local remotes = ReplicatedStorage:WaitForChild("Remotes")
local Notify, StateEvent, Action = remotes:WaitForChild("Notify"), remotes:WaitForChild("State"), remotes:WaitForChild("Action")
local lang = if string.sub(player.LocaleId, 1, 2) == "fr" then "fr" else "en"
local fmt = Economy.format

-- Un argument "@clé" est traduit côté client
local function L(key, ...)
	local args = { ... }
	for i, a in args do
		if type(a) == "string" and string.sub(a, 1, 1) == "@" then
			args[i] = Locale.get(lang, string.sub(a, 2))
		end
	end
	return Locale.get(lang, key, table.unpack(args))
end

local state -- dernier état reçu du serveur

-- ---------- SONS (fournis avec Roblox, aucun asset à importer) ----------
local sounds = {}
for name, d in {
	cash = { "electronicpingshort.wav", 1.6, 0.4 }, place = { "electronicpingshort.wav", 1, 0.6 }, upgrade = { "electronicpingshort.wav", 2, 0.5 },
	rebirth = { "victory.wav", 1, 0.6 }, warn = { "bass.wav", 0.7, 0.9 }, awake = { "bass.wav", 0.4, 1 }, zap = { "snap.mp3", 0.6, 0.8 }, alarm = { "electronicpingshort.wav", 0.6, 1 },
} do
	sounds[name] = new("Sound", { Name = name, SoundId = "rbxasset://sounds/" .. d[1], PlaybackSpeed = d[2], Volume = d[3], Parent = SoundService })
end
local function play(name)
	if sounds[name] then
		sounds[name]:Play()
	end
end

-- ---------- INTERFACE ----------
local gui = new("ScreenGui", { Name = "Game", ResetOnSpawn = false, IgnoreGuiInset = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, Parent = player:WaitForChild("PlayerGui") })
local overlay = new("ScreenGui", { Name = "Overlay", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = -1, Parent = player.PlayerGui })

-- Mise à l'échelle : les dimensions sont pensées pour un écran de 720 px de haut
local rootScale = new("UIScale", { Parent = gui })
local function rescale()
	local cam = workspace.CurrentCamera
	if cam then
		local v = cam.ViewportSize
		rootScale.Scale = math.clamp(math.min(v.Y / 720, v.X / 1100), 0.5, 1.6)
	end
end
rescale()
if workspace.CurrentCamera then
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(rescale)
end

-- Vignette rouge pendant le réveil
local vignette = new("Frame", { Name = "Vignette", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Parent = overlay }, {
	new("UIStroke", { Name = "Edge", Thickness = 26, Color = C.red, Transparency = 1, ApplyStrokeMode = Enum.ApplyStrokeMode.Border, LineJoinMode = Enum.LineJoinMode.Miter }),
})

-- Barre du géant
local giantBar = new("Frame", { Name = "GiantBar", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 8), Size = UDim2.fromOffset(380, 62), BackgroundColor3 = C.panel, BorderSizePixel = 0, Parent = gui }, { UI.corner(18), UI.stroke(4) })
local giantScale = new("UIScale", { Parent = giantBar })
local giantFace = UI.text({ Name = "Face", Text = "😴", TextSize = 40, Size = UDim2.fromOffset(60, 62), Position = UDim2.fromOffset(4, 0), Parent = giantBar })
local giantText = UI.text({ Name = "Status", TextSize = 23, Size = UDim2.new(1, -76, 0, 32), Position = UDim2.fromOffset(66, 4), TextXAlignment = Enum.TextXAlignment.Left, Parent = giantBar })
local noiseBack = new("Frame", { Name = "Noise", Size = UDim2.new(1, -80, 0, 14), Position = UDim2.fromOffset(66, 38), BackgroundColor3 = C.ink, BorderSizePixel = 0, Parent = giantBar }, { UI.corner(7) })
local noiseFill = new("Frame", { Name = "Fill", Size = UDim2.fromScale(0, 1), BackgroundColor3 = C.green, BorderSizePixel = 0, Parent = noiseBack }, { UI.corner(7) })
local eventText = UI.text({ Name = "Event", TextSize = 18, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 74), Size = UDim2.fromOffset(400, 22), TextColor3 = C.yellow, Parent = gui })

-- Argent, vitesse, amis
local wallet = new("Frame", { Name = "Wallet", AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 14, 1, -14), Size = UDim2.fromOffset(250, 146), BackgroundTransparency = 1, Parent = gui })
local cashText = UI.text({ Name = "Cash", Text = "$0", TextSize = 44, TextColor3 = Color3.fromRGB(120, 255, 130), Size = UDim2.new(1, 0, 0, 46), TextXAlignment = Enum.TextXAlignment.Left, Stroke = 3, Parent = wallet })
local cashScale = new("UIScale", { Parent = cashText })
local incomeText = UI.text({ Name = "Income", TextSize = 21, Size = UDim2.new(1, 0, 0, 22), Position = UDim2.fromOffset(0, 46), TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = C.yellow, Parent = wallet })
local friendBtn = UI.button({ Name = "Friends", TextSize = 14, BackgroundColor3 = C.blue, Size = UDim2.fromOffset(230, 24), Position = UDim2.fromOffset(0, 70), Parent = wallet }, function()
	pcall(function()
		if SocialService:CanSendGameInviteAsync(player) then
			SocialService:PromptGameInvite(player)
		end
	end)
end)
local speedBtn = UI.button({ Name = "Speed", BackgroundColor3 = C.green, Size = UDim2.fromOffset(230, 46), Position = UDim2.fromOffset(0, 100), RichText = true, Parent = wallet }, function()
	Action:FireServer("speed")
end)
local speedStroke = speedBtn:FindFirstChildOfClass("UIStroke")

if game:GetService("UserInputService").TouchEnabled then
	-- sur mobile, le joystick occupe le bas à gauche
	wallet.AnchorPoint = Vector2.new(1, 0)
	wallet.Position = UDim2.new(1, -14, 0.2, 0)
end

-- Fenêtres
local windows, current = {}, nil
local function toggle(name)
	for n, w in windows do
		w.frame.Visible = n == name and current ~= name
	end
	current = if current ~= name then name else nil
	if current then
		UI.pop(windows[name].frame)
		if windows[name].refresh then
			windows[name].refresh()
		end
	end
end
local function window(name, key, color)
	local frame, body = UI.window(gui, L(key), color, function()
		toggle(name)
	end)
	windows[name] = { frame = frame, body = body }
	return windows[name]
end

local menu = new("Frame", { Name = "Menu", AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 14, 0.42, 0), Size = UDim2.fromOffset(160, 160), BackgroundTransparency = 1, Parent = gui }, {
	new("UIGridLayout", { CellSize = UDim2.fromOffset(74, 74), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
})
local badges = {}
for i, m in { { "shop", "🛒", C.pink }, { "index", "📖", C.blue }, { "rebirth", "🔄", C.purple }, { "gifts", "🎁", C.yellow } } do
	local b = UI.button({ Name = m[1], LayoutOrder = i, BackgroundColor3 = m[3], Parent = menu }, function()
		toggle(m[1])
	end)
	UI.text({ Text = m[2], TextSize = 34, Size = UDim2.new(1, 0, 0, 48), Stroke = 0, Parent = b })
	UI.text({ Text = L(m[1]), TextSize = 16, Size = UDim2.new(1, 0, 0, 20), Position = UDim2.new(0, 0, 1, -24), Parent = b })
	badges[m[1]] = UI.text({ Name = "Badge", Text = "!", TextSize = 20, BackgroundTransparency = 0, BackgroundColor3 = C.red, Size = UDim2.fromOffset(24, 24), Position = UDim2.new(1, -16, 0, -8), Visible = false, ZIndex = 3, Parent = b })
	UI.corner(12).Parent = badges[m[1]]
end

-- Boutique
do
	local w = window("shop", "shop", C.pink)
	new("UIListLayout", { Padding = UDim.new(0, 10), SortOrder = Enum.SortOrder.LayoutOrder, Parent = w.body })
	local rows = {}
	local function row(def, isPass, order)
		local r = new("Frame", { Name = def.key, LayoutOrder = order, Size = UDim2.new(1, -14, 0, 74), BackgroundColor3 = C.panel2, BorderSizePixel = 0, Parent = w.body }, { UI.corner(14) })
		UI.text({ Text = def.icon, TextSize = 40, Size = UDim2.fromOffset(70, 74), Stroke = 0, Parent = r })
		UI.text({ Text = L(def.key), TextSize = 22, Size = UDim2.new(1, -230, 0, 26), Position = UDim2.fromOffset(72, 6), TextXAlignment = Enum.TextXAlignment.Left, Parent = r })
		local desc = UI.text({ Text = if def.minutes then "" else L(def.key .. "D"), Font = Enum.Font.GothamBold, TextSize = 13, TextWrapped = true, Size = UDim2.new(1, -230, 0, 38), Position = UDim2.fromOffset(72, 32), TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top, Stroke = 0, TextColor3 = Color3.fromRGB(220, 212, 245), Parent = r })
		local price = "R$ " .. def.price
		local b = UI.button({ Name = "Buy", Text = price, TextSize = 22, Size = UDim2.fromOffset(130, 48), AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -14, 0.5, 0), Parent = r }, function()
			Action:FireServer("buy", def.key)
		end)
		rows[def.key] = { def = def, button = b, desc = desc, price = price, pass = isPass }
		if def.id ~= 0 then
			task.defer(function()
				local ok, info = pcall(function()
					return MarketplaceService:GetProductInfoAsync(def.id, if isPass then Enum.InfoType.GamePass else Enum.InfoType.Product)
				end)
				if ok and info and info.PriceInRobux then
					rows[def.key].price = "R$ " .. info.PriceInRobux
					w.refresh()
				end
			end)
		elseif not RunService:IsStudio() then
			rows[def.key].price = L("soon")
			b.TextSize = 14
			b.BackgroundColor3 = C.grey
		end
	end
	for i, p in Config.Passes do
		row(p, true, i)
	end
	for i, p in Config.Products do
		row(p, false, 100 + i)
	end
	function w.refresh()
		for key, r in rows do
			local owned = r.pass and state and state.passes[key]
			r.button.Text = if owned then L("owned") else r.price
			if owned then
				r.button.BackgroundColor3 = C.grey
			end
			if r.def.minutes then
				r.desc.Text = L("cashD", fmt(Economy.reward(r.def, state and state.fullIncome or 0)))
			end
		end
	end
end

-- Index
do
	local w = window("index", "index", C.blue)
	local info = UI.text({ Name = "Info", TextSize = 19, Size = UDim2.new(1, 0, 0, 24), Position = UDim2.fromOffset(0, 60), Parent = w.frame })
	w.body.Position = UDim2.fromOffset(16, 90)
	w.body.Size = UDim2.new(1, -32, 1, -104)
	new("UIGridLayout", { CellSize = UDim2.fromOffset(134, 146), CellPadding = UDim2.fromOffset(9, 9), SortOrder = Enum.SortOrder.LayoutOrder, Parent = w.body })
	local cells = {}
	for i, c in Creatures.List do
		if c.zone > 0 then
			local rc = Creatures.Rarities[c.rarity].color
			local cell = new("Frame", { Name = c.id, LayoutOrder = i, BackgroundColor3 = C.panel2, BorderSizePixel = 0, Parent = w.body }, { UI.corner(12), UI.stroke(3, rc) })
			local vp = new("ViewportFrame", { Size = UDim2.new(1, 0, 0, 94), BackgroundTransparency = 1, Ambient = Color3.fromRGB(190, 190, 200), LightColor = Color3.new(1, 1, 1), Parent = cell })
			local cam = new("Camera", { FieldOfView = 40, CFrame = CFrame.lookAt(Vector3.new(4.5, 5.2, -11), Vector3.new(0, 3.1, 0)), Parent = vp })
			vp.CurrentCamera = cam
			local name = UI.text({ TextSize = 17, Size = UDim2.new(1, 0, 0, 20), Position = UDim2.fromOffset(0, 94), Parent = cell })
			local sub = UI.text({ TextSize = 14, Size = UDim2.new(1, 0, 0, 18), Position = UDim2.fromOffset(0, 118), TextColor3 = rc, Text = c.rarity, Parent = cell })
			cells[c.id] = { vp = vp, name = name, sub = sub, info = c }
		end
	end
	function w.refresh()
		local n = 0
		for id, cell in cells do
			local found = state and state.index[id]
			n += if found then 1 else 0
			cell.name.Text = if found then cell.info.name else "???"
			cell.sub.Text = if found then "$" .. fmt(cell.info.income) .. "/s" else cell.info.rarity
			if cell.shown ~= (found or false) then
				cell.shown = found or false
				local old = cell.vp:FindFirstChildOfClass("Model")
				if old then
					old:Destroy()
				end
				local m = Builder.build(id)
				if not found then -- silhouette mystère
					for _, p in m:GetDescendants() do
						if p:IsA("BasePart") then
							p.Color = C.ink
							p.Material = Enum.Material.SmoothPlastic
						end
					end
				end
				m.Parent = cell.vp
			end
		end
		info.Text = L("indexInfo", n, Creatures.Total, math.floor(n * Config.IndexBonus * 100 + 0.5))
	end
end

-- Renaissance
do
	local w = window("rebirth", "rebirth", C.purple)
	local text = UI.text({ TextSize = 25, TextWrapped = true, Size = UDim2.new(1, -40, 0, 210), Position = UDim2.fromOffset(20, 64), Parent = w.frame })
	local bar = new("Frame", { Size = UDim2.new(1, -80, 0, 26), Position = UDim2.fromOffset(40, 286), BackgroundColor3 = C.ink, BorderSizePixel = 0, Parent = w.frame }, { UI.corner(13) })
	local fill = new("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = C.green, BorderSizePixel = 0, Parent = bar }, { UI.corner(13) })
	local b = UI.button({ TextSize = 28, Size = UDim2.new(1, -80, 0, 74), Position = UDim2.fromOffset(40, 336), Parent = w.frame }, function()
		Action:FireServer("rebirth")
	end)
	function w.refresh()
		if not state then
			return
		end
		local r = state.rebirths
		local cost = Economy.rebirthCost(r)
		local next = Economy.slots({ rebirths = r + 1 }, state.passes)
		text.Text = L("rebirthInfo", tostring(1 + Config.RebirthBonus * r), tostring(1 + Config.RebirthBonus * (r + 1)), state.slots, next)
		b.Text = L("rebirthBtn", fmt(cost))
		b.BackgroundColor3 = if state.cash >= cost then C.green else C.grey
		fill.Size = UDim2.fromScale(math.clamp(state.cash / cost, 0, 1), 1)
	end
end

-- Cadeaux : quotidien + codes
do
	local w = window("gifts", "gifts", C.yellow)
	local title = UI.text({ TextSize = 27, Size = UDim2.new(1, 0, 0, 34), Position = UDim2.fromOffset(0, 70), Parent = w.frame })
	local days = new("Frame", { Size = UDim2.new(1, -40, 0, 86), Position = UDim2.fromOffset(20, 112), BackgroundTransparency = 1, Parent = w.frame }, {
		new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
	})
	local cells = {}
	for i in Config.Daily do
		cells[i] = new("Frame", { LayoutOrder = i, Size = UDim2.fromOffset(75, 86), BackgroundColor3 = C.panel2, BorderSizePixel = 0, Parent = days }, { UI.corner(12) })
		UI.text({ Text = tostring(i), TextSize = 16, Size = UDim2.new(1, 0, 0, 22), Parent = cells[i] })
		UI.text({ Text = if i == #Config.Daily then "💎" else "💰", TextSize = 30, Size = UDim2.new(1, 0, 0, 36), Position = UDim2.fromOffset(0, 20), Stroke = 0, Parent = cells[i] })
		UI.text({ Name = "Amount", TextSize = 16, Size = UDim2.new(1, 0, 0, 22), Position = UDim2.fromOffset(0, 60), TextColor3 = C.yellow, Parent = cells[i] })
	end
	local claim = UI.button({ TextSize = 26, Size = UDim2.new(1, -160, 0, 62), Position = UDim2.fromOffset(80, 218), Parent = w.frame }, function()
		Action:FireServer("daily")
	end)
	local box = new("TextBox", { PlaceholderText = L("codeHint"), Text = "", Font = UI.Font, TextSize = 24, TextColor3 = C.white, PlaceholderColor3 = Color3.fromRGB(170, 160, 205), BackgroundColor3 = C.ink, ClearTextOnFocus = false, Size = UDim2.new(1, -290, 0, 56), Position = UDim2.fromOffset(80, 330), Parent = w.frame }, { UI.corner(12) })
	UI.button({ Text = L("redeem"), BackgroundColor3 = C.blue, Size = UDim2.fromOffset(120, 56), Position = UDim2.new(1, -200, 0, 330), Parent = w.frame }, function()
		Action:FireServer("code", box.Text)
		box.Text = ""
	end)
	function w.refresh()
		if not state then
			return
		end
		title.Text = L("daily", state.daily.day)
		for i, cell in cells do
			cell.BackgroundColor3 = if i == state.daily.day then C.purple else C.panel2
			cell.Amount.Text = "$" .. fmt(Economy.reward(Config.Daily[i], state.fullIncome))
		end
		claim.Text = if state.daily.ready then L("claim") else L("tomorrow")
		claim.BackgroundColor3 = if state.daily.ready then C.green else C.grey
	end
end

-- Messages
local toasts = new("Frame", { Name = "Toasts", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 148), Size = UDim2.fromOffset(640, 190), BackgroundTransparency = 1, Parent = gui }, {
	new("UIListLayout", { Padding = UDim.new(0, 4), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
})
local toastOrder = 0
local active = {}
local function toast(text)
	toastOrder -= 1
	local t = UI.text({ Text = text, TextSize = 25, TextWrapped = true, Size = UDim2.new(1, 0, 0, 32), LayoutOrder = toastOrder, Stroke = 3, Parent = toasts })
	UI.pop(t)
	table.insert(active, t)
	if #active > 5 then
		table.remove(active, 1):Destroy()
	end
	task.delay(4, function()
		local i = table.find(active, t)
		if i then
			table.remove(active, i)
			t:Destroy()
		end
	end)
end

-- Tutoriel
local tut = UI.text({ Name = "Tutorial", TextSize = 24, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 100), Size = UDim2.fromOffset(640, 42), BackgroundTransparency = 0.1, BackgroundColor3 = C.purple, Visible = false, Parent = gui })
UI.corner(14).Parent = tut
UI.stroke(3).Parent = tut

-- Révélation d'une nouvelle créature
local reveal = new("Frame", { Name = "Reveal", Visible = false, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.55), Size = UDim2.fromOffset(330, 320), BackgroundColor3 = C.panel, ZIndex = 8, Parent = gui }, { UI.corner(24), UI.stroke(6, C.yellow) })
UI.text({ Text = L("newFound"), TextSize = 28, TextColor3 = C.yellow, Size = UDim2.new(1, 0, 0, 44), Position = UDim2.fromOffset(0, 6), Stroke = 3, Parent = reveal })
local revealVp = new("ViewportFrame", { Size = UDim2.new(1, 0, 0, 190), Position = UDim2.fromOffset(0, 48), BackgroundTransparency = 1, Ambient = Color3.fromRGB(190, 190, 200), LightColor = Color3.new(1, 1, 1), Parent = reveal })
revealVp.CurrentCamera = new("Camera", { FieldOfView = 40, CFrame = CFrame.lookAt(Vector3.new(0, 5, -13), Vector3.new(0, 3.2, 0)), Parent = revealVp })
local revealName = UI.text({ TextSize = 32, Size = UDim2.new(1, 0, 0, 36), Position = UDim2.fromOffset(0, 236), Stroke = 3, Parent = reveal })
local revealSub = UI.text({ TextSize = 21, Size = UDim2.new(1, 0, 0, 26), Position = UDim2.fromOffset(0, 274), Parent = reveal })
local revealModel, revealToken = nil, 0
local function discover(id, mut)
	local c = Creatures.ById[id]
	if revealModel then
		revealModel:Destroy()
	end
	revealModel = Builder.build(id, mut)
	revealModel.Parent = revealVp
	revealName.Text = c.name
	revealSub.Text = c.rarity .. "  •  $" .. fmt(c.income) .. "/s"
	revealSub.TextColor3 = Creatures.Rarities[c.rarity].color
	reveal.Visible = true
	UI.pop(reveal)
	play("rebirth")
	revealToken += 1
	local mine = revealToken
	task.delay(2.6, function()
		if mine == revealToken then
			reveal.Visible = false
		end
	end)
end

-- ---------- ÉTAT DU JOUEUR ----------
local function updateBases()
	for _, b in workspace.Map.Bases:GetChildren() do
		local shield = b:FindFirstChild("Shield")
		if shield then
			-- le propriétaire traverse son propre bouclier
			shield.CanCollide = b:GetAttribute("Locked") == true and b:GetAttribute("OwnerId") ~= player.UserId
		end
	end
end

StateEvent.OnClientEvent:Connect(function(s)
	local gained = state and s.cash > state.cash
	state = s
	cashText.Text = "$" .. fmt(s.cash)
	incomeText.Text = L("perSec", fmt(s.income))
	if gained and not s.passes.AutoCollect then
		cashScale.Scale = 1.15
		TweenService:Create(cashScale, TweenInfo.new(0.25), { Scale = 1 }):Play()
	end
	friendBtn.Text = if s.friends > 0 then L("friends", math.min(s.friends, Config.FriendMax) * Config.FriendBonus * 100) else L("invite")
	local sp = Economy.speed(s.speed)
	if s.speed >= Config.MaxSpeedLevel then
		speedBtn.Text = "⚡ " .. L("maxed")
		speedBtn.BackgroundColor3 = C.grey
	else
		local cost = Economy.speedCost(s.speed)
		speedBtn.Text = "⚡ " .. L("speedBtn", sp, sp + 1) .. '\n<font size="16">$' .. fmt(cost) .. "</font>"
		speedBtn.BackgroundColor3 = if s.cash >= cost then C.green else C.grey
	end
	badges.gifts.Visible = s.daily.ready
	badges.rebirth.Visible = s.cash >= Economy.rebirthCost(s.rebirths)
	tut.Visible = s.tut < 4
	if s.tut < 4 then
		tut.Text = L("tut" .. s.tut)
	end
	if current then
		windows[current].refresh()
	end
end)

-- ---------- GÉANT ----------
local tint = new("ColorCorrectionEffect", { Parent = Lighting })
local giant = workspace:WaitForChild("Map"):WaitForChild("Giant")
local giantBase, lids = {}, {}
for _, p in giant:GetChildren() do
	giantBase[p] = p.CFrame
	if p.Name == "Lid" or p.Name == "Lash" then
		table.insert(lids, p)
	end
end
local shake = 0

local function onGiant()
	local st = workspace:GetAttribute("GiantState")
	local awake, warn_ = st == "Awake", st == "Warn"
	giantFace.Text = if awake then "👁️" elseif warn_ then "😨" else "😴"
	giantText.Text = L(if awake then "giantAwake" elseif warn_ then "giantWarn" else "giantSleep")
	giantBar.BackgroundColor3 = if awake then C.red elseif warn_ then Color3.fromRGB(214, 128, 30) else C.panel
	TweenService:Create(giantScale, TweenInfo.new(0.2, Enum.EasingStyle.Back), { Scale = if awake then 1.25 elseif warn_ then 1.1 else 1 }):Play()
	TweenService:Create(vignette.Edge, TweenInfo.new(0.25), { Transparency = if awake then 0.25 elseif warn_ then 0.65 else 1, Color = if awake then C.red else C.yellow }):Play()
	TweenService:Create(tint, TweenInfo.new(0.25), { TintColor = if awake then Color3.fromRGB(255, 176, 176) else C.white }):Play()
	for _, l in lids do
		TweenService:Create(l, TweenInfo.new(0.2), { Transparency = if awake then 1 elseif warn_ then 0.35 else 0 }):Play()
	end
	-- la bulle au nez éclate au réveil
	giant.Bubble.Transparency = if awake then 1 else 0.45
	if awake then
		shake = 0.5
		play("awake")
	elseif warn_ then
		shake = 0.25
		play("warn")
	end
end
workspace:GetAttributeChangedSignal("GiantState"):Connect(onGiant)
onGiant()

local function onNoise()
	local n = (workspace:GetAttribute("Noise") or 0) / 100
	noiseFill.Size = UDim2.fromScale(n, 1)
	noiseFill.BackgroundColor3 = if workspace:GetAttribute("Sedated") then C.blue elseif n > 0.75 then C.red elseif n > 0.45 then C.yellow else C.green
end
workspace:GetAttributeChangedSignal("Noise"):Connect(onNoise)
workspace:GetAttributeChangedSignal("Sedated"):Connect(onNoise)

-- ---------- NOTIFICATIONS ----------
local handlers = {}
function handlers.toast(key, ...)
	toast(L(key, ...))
end
function handlers.sound(name)
	play(name)
end
function handlers.cash(amount)
	play("cash")
	toast(L("collected", fmt(amount)))
end
function handlers.alarm()
	for i = 0, 3 do
		task.delay(i * 0.3, play, "alarm")
	end
end
function handlers.discover(id, mut)
	discover(id, mut)
end
function handlers.knock(velocity)
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if root then
		root.AssemblyLinearVelocity = velocity
		local hum = char:FindFirstChildOfClass("Humanoid")
		if hum then
			hum:ChangeState(Enum.HumanoidStateType.FallingDown)
			task.delay(1, function()
				hum:ChangeState(Enum.HumanoidStateType.GettingUp)
			end)
		end
	end
	play("zap")
end
function handlers.zap(position, reason)
	play("zap")
	if reason == "caughtGiant" then
		-- rayon laser depuis chaque œil
		for p, cf in giantBase do
			if p.Name == "Pupil" then
				local from = cf.Position
				local len = (position - from).Magnitude
				local beam = new("Part", { Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false, Material = Enum.Material.Neon, Color = C.red, Size = Vector3.new(2.5, 2.5, len), CFrame = CFrame.lookAt(from, position) * CFrame.new(0, 0, -len / 2), Parent = workspace })
				TweenService:Create(beam, TweenInfo.new(0.5), { Transparency = 1, Size = Vector3.new(0.1, 0.1, len) }):Play()
				task.delay(0.55, function()
					beam:Destroy()
				end)
			end
		end
	end
end
Notify.OnClientEvent:Connect(function(kind, ...)
	local h = handlers[kind]
	if h then
		h(...)
	end
end)

-- ---------- BOUTONS "VENDRE / VOLER" ----------
local function setupPrompt(p)
	if not p:IsA("ProximityPrompt") then
		return
	end
	p.ActionText = L(string.lower(p.Name))
	local model = p:FindFirstAncestorOfClass("Model")
	if model then
		p.ObjectText = model.Name
		if p.Name == "Sell" then
			p.Enabled = model:GetAttribute("OwnerId") == player.UserId
		elseif p.Name == "Steal" then
			p.Enabled = model:GetAttribute("OwnerId") ~= player.UserId
		end
	end
end
for _, folder in { workspace:WaitForChild("Displayed"), workspace:WaitForChild("Spawned") } do
	folder.DescendantAdded:Connect(function(d)
		if d:IsA("ProximityPrompt") then
			task.defer(setupPrompt, d)
		end
	end)
	for _, d in folder:GetDescendants() do
		setupPrompt(d)
	end
end
for _, b in workspace.Map:WaitForChild("Bases"):GetChildren() do
	b:GetAttributeChangedSignal("Locked"):Connect(function()
		task.defer(updateBases)
	end)
	b:GetAttributeChangedSignal("OwnerId"):Connect(function()
		task.defer(updateBases)
	end)
end
updateBases()

-- ---------- BULLES DE RÊVE ----------
-- Trajectoire calculée depuis l'horloge du serveur : fluide et identique pour tous.
local orbs = {}
local orbFolder = new("Folder", { Name = "Orbs", Parent = workspace })
for zone, info in Config.Zones do
	for k = 1, info.orbs do
		orbs[#orbs + 1] = {
			z = -(zone - 1) * Config.ZoneLength - k * Config.ZoneLength / (info.orbs + 1),
			rate = 0.55 + zone * 0.11 + k * 0.07,
			phase = zone * 1.7 + k * 2.1,
			part = new("Part", { Name = "Orb", Shape = Enum.PartType.Ball, Size = Vector3.new(11, 11, 11), Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false, Material = Enum.Material.Neon, Color = info.accent, Transparency = 0.3, Parent = orbFolder }),
		}
	end
end

-- ---------- FLÈCHE DU TUTORIEL ----------
local arrow = new("Part", { Name = "Arrow", Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, Transparency = 1, Size = Vector3.new(1, 1, 1), Parent = workspace })
local arrowEnd = new("Attachment", { Parent = arrow })
local beam = new("Beam", { Attachment1 = arrowEnd, Width0 = 1.6, Width1 = 1.6, FaceCamera = true, Segments = 12, LightEmission = 1, LightInfluence = 0, Color = ColorSequence.new(C.yellow), Transparency = NumberSequence.new(0.15), Enabled = false, Parent = arrow })

local function tutorialTarget(root)
	if not state or state.tut > 2 then
		return nil
	end
	local base = workspace.Map.Bases:FindFirstChild("Base" .. state.base)
	if state.tut == 0 and not state.carrying then
		local best, dist
		for _, m in workspace.Spawned:GetChildren() do
			local pos = m:GetPivot().Position
			if pos.Z > -Config.ZoneLength then
				local d = (pos - root.Position).Magnitude
				if not dist or d < dist then
					best, dist = pos, d
				end
			end
		end
		return best
	elseif base then
		return if state.tut == 2 then base.CoinPad.Position else base.Floor.Position
	end
	return nil
end

-- ---------- BOUCLE D'ANIMATION ----------
local lastOrbHit = 0
RunService.RenderStepped:Connect(function(dt)
	local now = workspace:GetServerTimeNow()
	local awake = workspace:GetAttribute("GiantState") == "Awake"
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")

	for _, o in orbs do
		local pos = Vector3.new(math.sin(now * o.rate + o.phase) * 46, 6, o.z)
		o.part.CFrame = CFrame.new(pos)
		-- inoffensives quand le géant est réveillé : on doit pouvoir rester immobile
		o.part.Transparency = if awake then 0.85 else 0.3
		if root and not awake and now - lastOrbHit > 1.5 and (root.Position - pos).Magnitude < 7 then
			lastOrbHit = now
			Action:FireServer("orb")
		end
	end

	-- respiration du géant
	local breath = if awake then 0 else math.sin(now * 1.3) * 2.2
	for p, cf in giantBase do
		if string.sub(p.Name, 1, 4) ~= "Body" and p.Name ~= "EndWall" then
			p.CFrame = cf + Vector3.new(0, breath, 0)
		end
	end

	-- créatures exposées qui se dandinent (uniquement celles proches)
	if root then
		for _, folder in { workspace.Displayed, workspace.Spawned } do
			for _, m in folder:GetChildren() do
				local home = m:GetAttribute("Home")
				if not home then
					home = m:GetPivot()
					m:SetAttribute("Home", home)
				end
				if (home.Position - root.Position).Magnitude < 90 then
					local t = now * 2.4 + home.Position.X + home.Position.Z
					m:PivotTo(home * CFrame.new(0, math.abs(math.sin(t)) * 0.45, 0) * CFrame.Angles(0, 0, math.sin(t) * 0.06))
				end
			end
		end
	end

	-- secousse de caméra
	if shake > 0 then
		shake = math.max(0, shake - dt)
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if hum then
			hum.CameraOffset = if shake > 0 then Vector3.new(math.random() - 0.5, math.random() - 0.5, 0) * shake * 2 else Vector3.zero
		end
	end

	-- événement en cours / prochain
	local e = workspace:GetAttribute("Event")
	local target = workspace:GetAttribute(if e then "EventEnds" else "NextEvent")
	if target then
		local left = math.max(0, math.floor(target - now))
		eventText.Text = (if e then "🌟 " .. L(e) else "🌟") .. string.format("  %d:%02d", left // 60, left % 60)
	end

	-- tutoriel
	local goal = root and tutorialTarget(root)
	beam.Enabled = goal ~= nil
	if goal then
		arrow.Position = goal
		beam.Attachment0 = root:FindFirstChild("RootAttachment") or root:FindFirstChildOfClass("Attachment")
	end
	if state and state.tut == 3 and speedStroke then
		speedStroke.Color = if now % 0.6 < 0.3 then C.yellow else C.ink
	elseif speedStroke then
		speedStroke.Color = C.ink
	end

	if revealModel and reveal.Visible then
		revealModel:PivotTo(CFrame.new(0, 2.5, 0) * CFrame.Angles(0, math.sin(now * 2) * 0.6, 0))
	end
end)
