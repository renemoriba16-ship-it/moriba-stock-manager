-- Point d'entrée du serveur : connexion des joueurs et boucle de jeu.
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")
local Shared = game:GetService("ReplicatedStorage").Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)

local Map = require(script.Parent.MapBuilder)
local Session = require(script.Parent.Session)
local Data = require(script.Parent.DataService)
local CreatureService = require(script.Parent.CreatureService)
local Giant = require(script.Parent.GiantService)
local Shop = require(script.Parent.ShopService)

Map.build()
CreatureService.init({
	addNoise = Giant.addNoise,
	event = function()
		return Giant.event
	end,
})
Giant.start()
Shop.init()

-- ---------- OREILLER ----------
local function givePillow(s)
	local backpack = s.player:FindFirstChildOfClass("Backpack")
	local char = s.player.Character
	if not backpack or not char then
		return
	end
	for _, holder in { backpack, char } do
		local old = holder:FindFirstChild("Pillow")
		if old then
			old:Destroy()
		end
	end
	local tool = Instance.new("Tool")
	tool.Name = "Pillow"
	tool.ToolTip = "Bonk!"
	tool.CanBeDropped = false
	tool.Grip = CFrame.new(0, -1.6, 0)
	local handle = Instance.new("Part")
	handle.Name = "Handle"
	handle.Size = Vector3.new(2.4, 3.4, 0.9)
	handle.Color = if s.passes.VIP then Color3.fromRGB(255, 205, 60) else Color3.fromRGB(250, 248, 255)
	handle.Material = if s.passes.VIP then Enum.Material.Foil else Enum.Material.Fabric
	handle.Massless = true
	handle.CanCollide = false
	handle.Parent = tool
	tool.Activated:Connect(function()
		local now = os.clock()
		local root = Session.root(s.player)
		if not root or now - s.lastSwing < 0.9 then
			return
		end
		s.lastSwing = now
		local anim = Instance.new("StringValue") -- déclenche l'animation de frappe par défaut
		anim.Name = "toolanim"
		anim.Value = "Slash"
		anim.Parent = tool
		for other, o in Session.byPlayer do
			local oroot = other ~= s.player and Session.root(other)
			if oroot then
				local offset = oroot.Position - root.Position
				local front = offset.Magnitude < 4 or root.CFrame.LookVector:Dot(offset.Unit) > 0.2
				if offset.Magnitude < 11 and front then
					-- on ne bouscule que les voleurs et les intrus : pas de harcèlement gratuit
					local thief = o.carrying and o.carrying.victim
					if thief or Map.insideBase(s.base, oroot.Position) then
						if thief then
							CreatureService.drop(o)
							Session.toast(s.player, "saved")
						end
						local dir = Vector3.new(offset.X, 0, offset.Z)
						dir = if dir.Magnitude > 0.1 then dir.Unit else root.CFrame.LookVector
						o.lastPos = nil
						o.teleportedAt = now
						Session.Notify:FireClient(other, "knock", dir * 60 + Vector3.new(0, 38, 0))
						Session.toast(other, "hitYou", s.player.DisplayName)
					end
				end
			end
		end
	end)
	tool.Parent = backpack
end

local function nameTag(s, char)
	local head = char:WaitForChild("Head", 5)
	if not head or not s.passes.VIP or head:FindFirstChild("VipTag") then
		return
	end
	local gui = Instance.new("BillboardGui")
	gui.Name = "VipTag"
	gui.Size = UDim2.fromScale(5, 1.2)
	gui.StudsOffset = Vector3.new(0, 3.2, 0)
	gui.MaxDistance = 80
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.FredokaOne
	t.TextScaled = true
	t.Text = "👑 VIP"
	t.TextColor3 = Color3.fromRGB(255, 210, 60)
	t.TextStrokeTransparency = 0.2
	t.Parent = gui
	gui.Parent = head
end

-- ---------- BASES ----------
local function freeBase()
	for _, b in Map.bases do
		if not b.owner then
			return b
		end
	end
	return nil
end

local function setShield(base, on)
	base.shield.CanCollide = on
	base.shield.Transparency = if on then 0.1 else 1
	base.model:SetAttribute("Locked", on)
end

local function lockBase(s)
	local time = if s.passes.LongLock then Config.LockTimePass else Config.LockTime
	s.lockedUntil = os.clock() + time
	setShield(s.base, true)
	Session.toast(s.player, "locked", time)
	-- expulse les intrus (et récupère ce qu'ils volaient)
	for other, o in Session.byPlayer do
		local root = o ~= s and Session.root(other)
		if root and Map.insideBase(s.base, root.Position) then
			if o.carrying and o.carrying.victim == s then
				CreatureService.drop(o)
			end
			Session.teleport(other, o.base.spawn)
		end
	end
end

local function collect(s)
	local amount = math.floor(s.data.pot)
	if amount < 1 or os.clock() - (s.lastCollect or 0) < 3 then
		return
	end
	s.lastCollect = os.clock()
	s.data.pot -= amount
	Session.addCash(s, amount)
	Session.Notify:FireClient(s.player, "cash", amount)
	Session.tutorial(s, 2)
end

-- ---------- JOUEURS ----------
local function onCharacter(s, char)
	local hum = char:WaitForChild("Humanoid", 10)
	if not hum or not char:WaitForChild("HumanoidRootPart", 10) or s.closed then
		return
	end
	task.wait() -- laisse Roblox placer le personnage avant de le déplacer
	Session.teleport(s.player, s.base.spawn)
	Session.updateSpeed(s)
	givePillow(s)
	hum.Died:Connect(function()
		CreatureService.drop(s)
	end)
	nameTag(s, char)
end

local function countFriends()
	local list = Players:GetPlayers()
	for _, p in list do
		task.spawn(function()
			local n = 0
			for _, q in list do
				if p ~= q then
					local ok, yes = pcall(function()
						return p:IsFriendsWithAsync(q.UserId)
					end)
					if ok and yes then
						n += 1
					end
				end
			end
			local s = Session.get(p)
			if s and s.friends ~= n then
				s.friends = n
				s.dirty = true
			end
		end)
	end
end

local joining = {}
local function onPlayer(player)
	if joining[player] or Session.byPlayer[player] then
		return
	end
	joining[player] = true
	local data, reason = Data.load(player.UserId, function()
		return player.Parent ~= nil
	end)
	joining[player] = nil
	if not data then
		if reason ~= "left" then
			-- mieux vaut faire rejoindre que d'écraser une sauvegarde
			player:Kick("Your save could not be loaded. Please rejoin! / Sauvegarde inaccessible, rejoins le jeu !")
		end
		return
	end
	local base = freeBase()
	if not player.Parent or not base then
		Data.save(player.UserId, data, true)
		if player.Parent then
			player:Kick("Server full / Serveur plein")
		end
		return
	end
	base.owner = player
	local s = {
		player = player, data = data, base = base, passes = {}, friends = 0,
		stolen = {}, displays = {}, lockedUntil = 0, lastSwing = 0, dirty = true, lastSave = os.clock(),
	}
	Session.byPlayer[player] = s
	base.model:SetAttribute("OwnerId", player.UserId)
	base.nameText.Text = player.DisplayName
	s.onVip = function()
		givePillow(s)
		if player.Character then
			nameTag(s, player.Character)
		end
	end

	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	for _, name in { "Cash", "Rebirths" } do
		local v = Instance.new(if name == "Cash" then "StringValue" else "IntValue")
		v.Name = name
		v.Parent = stats
	end
	stats.Parent = player
	s.stats = stats

	CreatureService.showAll(s)
	player.CharacterAdded:Connect(function(char)
		CreatureService.drop(s)
		onCharacter(s, char)
	end)
	if player.Character then
		task.spawn(onCharacter, s, player.Character)
	end
	task.spawn(function()
		Shop.loadPasses(s)
		if s.closed then
			return
		end
		if data.lastSeen > 0 then
			local away = math.clamp(os.time() - data.lastSeen, 0, Config.OfflineMaxHours * 3600)
			local gain = math.floor(Economy.income(data, s.passes, 0) * away * Config.OfflineRate)
			if away > 120 and gain > 0 then
				data.pot += gain
				Session.toast(player, "offline", Economy.format(gain))
			end
		end
		Session.push(s)
		pcall(function()
			game:GetService("AnalyticsService"):LogOnboardingFunnelStepEvent(player, 1, "Joined")
		end)
	end)
	countFriends()
end

local saving = 0 -- sauvegardes finales en cours
local function closeSession(player)
	local s = Session.byPlayer[player]
	if not s then
		return
	end
	CreatureService.cleanup(s)
	Session.byPlayer[player] = nil
	local b = s.base
	b.owner = nil
	b.model:SetAttribute("OwnerId", nil)
	b.nameText.Text = "…"
	b.coinText.Text = "$0"
	b.lockText.Text = "🔓"
	setShield(b, false)
	saving += 1
	Data.save(player.UserId, s.data, true)
	saving -= 1
end

Players.PlayerAdded:Connect(onPlayer)
Players.PlayerRemoving:Connect(function(player)
	closeSession(player)
	countFriends()
end)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayer, p)
end
game:BindToClose(function()
	for _, p in Players:GetPlayers() do
		task.spawn(closeSession, p)
	end
	local start = os.clock()
	while saving > 0 and os.clock() - start < 25 do
		task.wait(0.1)
	end
end)

-- ---------- ACTIONS DU CLIENT ----------
local Actions = {}

function Actions.speed(s)
	local cost = Economy.speedCost(s.data.speed)
	if s.data.speed >= Config.MaxSpeedLevel then
		return
	end
	if s.data.cash < cost then
		return Session.toast(s.player, "noCash")
	end
	s.data.cash -= cost
	s.data.speed += 1
	s.dirty = true
	Session.updateSpeed(s)
	Session.Notify:FireClient(s.player, "sound", "upgrade")
	Session.tutorial(s, 3)
end

function Actions.rebirth(s)
	local cost = Economy.rebirthCost(s.data.rebirths)
	if s.data.cash < cost then
		return Session.toast(s.player, "noCash")
	end
	s.data.cash = 0
	s.data.speed = 0
	s.data.rebirths += 1
	s.dirty = true
	Session.updateSpeed(s)
	CreatureService.refreshSlots(s)
	CreatureService.tryStarter(s)
	Session.toast(s.player, "rebirthDone", s.data.rebirths)
	Session.Notify:FireClient(s.player, "sound", "rebirth")
end

function Actions.buy(s, key)
	if type(key) == "string" then
		Shop.buy(s, key)
	end
end

function Actions.code(s, text)
	Shop.redeem(s, text)
end

function Actions.daily(s)
	Shop.daily(s)
end

function Actions.orb(s)
	-- signalé par le client (positions fluides) ; mentir ne ferait que pénaliser le joueur lui-même
	local root = Session.root(s.player)
	if root and Map.zoneAt(root.Position) > 1 and Giant.state() ~= "Awake" then
		Giant.sendHome(s, "caughtOrb")
	end
end

Session.Action.OnServerEvent:Connect(function(player, name, arg)
	local s = Session.get(player)
	local fn = type(name) == "string" and Actions[name]
	if not s or not fn or s.closed then
		return
	end
	-- limite de débit : 12 actions par seconde
	local now = os.clock()
	if now - (s.actWindow or 0) > 1 then
		s.actWindow, s.actCount = now, 0
	end
	s.actCount += 1
	if s.actCount <= 12 then
		fn(s, arg)
	end
end)

-- ---------- BOUCLES ----------
local function fast(dt)
	local now = os.clock()
	Giant.step(dt)
	for player, s in Session.byPlayer do
		local root = Session.root(player)
		if root then
			local pos = root.Position
			-- anti-téléportation, seulement quand on porte quelque chose
			if s.carrying and s.lastPos and now - (s.teleportedAt or 0) > 2 then
				local d = Vector3.new(pos.X - s.lastPos.X, 0, pos.Z - s.lastPos.Z).Magnitude
				if d > Economy.speed(s.data.speed) * dt * 2 + 25 then
					Giant.sendHome(s, "caughtOrb")
				end
			end
			s.lastPos = pos
			if Map.insideBase(s.base, pos) then
				if s.carrying then
					local victim = CreatureService.deposit(s)
					if victim then
						-- vol réussi : on sauvegarde les deux joueurs tout de suite
						for _, x in { s, victim } do
							if not x.closed then
								task.spawn(Data.save, x.player.UserId, x.data)
							end
						end
					end
				end
				local p = s.base.cf:PointToObjectSpace(pos)
				if math.abs(p.X) < 5.5 and math.abs(p.Z + 20) < 5.5 then
					collect(s)
				elseif math.abs(p.X) < 4.5 and math.abs(p.Z + 8) < 4.5 and s.lockedUntil < now then
					lockBase(s)
				end
			end
		else
			s.lastPos = nil
		end
		if s.dirty and now - (s.lastPush or 0) > 0.2 then
			s.lastPush = now
			Session.push(s)
		end
	end
end

local function slow(dt)
	local now = os.clock()
	for player, s in Session.byPlayer do
		s.data.played += dt
		local income = Session.income(s) * dt
		if s.passes.AutoCollect then
			Session.addCash(s, income + s.data.pot)
			s.data.pot = 0
			if income > 0 then
				Session.tutorial(s, 2)
			end
		else
			s.data.pot += income
		end
		s.dirty = true
		s.base.coinText.Text = "$" .. Economy.format(s.data.pot)
		local left = math.ceil(s.lockedUntil - now)
		if left > 0 then
			s.base.lockText.Text = "🔒 " .. left
		elseif s.base.model:GetAttribute("Locked") then
			setShield(s.base, false)
			s.base.lockText.Text = "🔓"
		end
		s.stats.Cash.Value = "$" .. Economy.format(s.data.cash)
		s.stats.Rebirths.Value = s.data.rebirths
		if now - s.lastSave > 90 then
			s.lastSave = now
			task.spawn(Data.save, player.UserId, s.data)
		end
	end
end

local function loop(interval, fn)
	task.spawn(function()
		local last = os.clock()
		while true do
			task.wait(interval)
			local now = os.clock()
			local ok, err = xpcall(fn, debug.traceback, now - last)
			last = now
			if not ok then
				warn("[Boucle] " .. tostring(err))
			end
		end
	end)
end
loop(0.1, fast)
loop(1, slow)
loop(2, CreatureService.spawnStep)

-- ---------- ÉVÉNEMENTS ----------
task.spawn(function()
	local i = math.random(#Config.Events)
	while true do
		workspace:SetAttribute("NextEvent", workspace:GetServerTimeNow() + Config.EventEvery)
		task.wait(Config.EventEvery)
		local e = Config.Events[i]
		i = i % #Config.Events + 1
		Giant.event = e
		workspace:SetAttribute("Event", e.key)
		workspace:SetAttribute("EventEnds", workspace:GetServerTimeNow() + Config.EventDuration)
		Session.toastAll("eventStart", "@" .. e.key)
		task.wait(Config.EventDuration)
		Giant.event = nil
		workspace:SetAttribute("Event", nil)
	end
end)

-- ---------- CLASSEMENT MONDIAL ----------
task.spawn(function()
	local ok, top = pcall(function()
		return DataStoreService:GetOrderedDataStore("TopEarned_v1")
	end)
	if not ok then
		return
	end
	local names = {}
	while true do
		if not RunService:IsStudio() then
			for player, s in table.clone(Session.byPlayer) do
				pcall(function()
					top:SetAsync(tostring(player.UserId), math.floor(math.min(s.data.earned, 9e15)))
				end)
			end
		end
		pcall(function()
			local lines = { "🏆 TOP EARNERS" }
			for rank, e in top:GetSortedAsync(false, 10):GetCurrentPage() do
				if not names[e.key] then
					local good, name = pcall(Players.GetNameFromUserIdAsync, Players, tonumber(e.key))
					names[e.key] = if good then name else "?"
				end
				table.insert(lines, rank .. ". " .. names[e.key] .. " — $" .. Economy.format(e.value))
			end
			Map.boardText.Text = table.concat(lines, "\n")
		end)
		task.wait(120)
	end
end)
