-- Mini-moteur Roblox pour tester sans Studio. Les instances sont de vraies instances Lune :
-- toute classe, propriété ou type de valeur invalide provoque une erreur, comme dans Studio.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local rbx = require("@lune/roblox")

local Engine = { now = 1000, errors = {}, warnings = {}, epoch = 1_800_000_000, isStudio = false }

-- ---------- ordonnanceur à temps virtuel ----------
local queue, seq = {}, 0
local function resume(th, ...)
	local ok, err = coroutine.resume(th, ...)
	if not ok then
		table.insert(Engine.errors, tostring(err) .. "\n" .. debug.traceback(th))
	end
end
local function schedule(at, th, ...)
	seq += 1
	table.insert(queue, { at = at, seq = seq, th = th, args = table.pack(...) })
end
local task_ = {}
function task_.spawn(f, ...)
	local th = if type(f) == "thread" then f else coroutine.create(f)
	resume(th, ...)
	return th
end
function task_.defer(f, ...)
	local th = coroutine.create(f)
	schedule(Engine.now, th, ...)
	return th
end
function task_.delay(t, f, ...)
	local th = coroutine.create(f)
	schedule(Engine.now + (t or 0), th, ...)
	return th
end
function task_.wait(t)
	local start = Engine.now
	schedule(Engine.now + math.max(t or 0, 1 / 60), coroutine.running())
	coroutine.yield()
	return Engine.now - start
end
Engine.task = task_

-- ---------- signaux ----------
local function Signal()
	local s = { list = {} }
	function s:Connect(f)
		local c = { f = f, Connected = true }
		function c:Disconnect()
			c.Connected = false
		end
		table.insert(s.list, c)
		return c
	end
	function s:Once(f)
		local c
		c = s:Connect(function(...)
			c:Disconnect()
			f(...)
		end)
		return c
	end
	function s:Wait()
		local th = coroutine.running()
		s:Once(function(...)
			schedule(Engine.now, th, ...)
		end)
		return coroutine.yield()
	end
	function s:Fire(...)
		for _, c in table.clone(s.list) do
			if c.Connected then
				task_.spawn(c.f, ...)
			end
		end
	end
	return s
end

-- ---------- instances ----------
local proxies = setmetatable({}, { __mode = "k" }) :: any
local meta = {}
local realOf, signalsOf, extraOf = {}, {}, {}
local function isProxy(v)
	return type(v) == "table" and realOf[v] ~= nil
end
local function wrap(real)
	if real == nil then
		return nil
	end
	for _, p in proxies[real.ClassName] or {} do
		if realOf[p] == real then
			return p
		end
	end
	error("instance inconnue " .. tostring(real))
end
-- Identité : Lune recrée un userdata à chaque accès, on tient donc notre propre arbre.
local parentOf, childrenOf = {}, {}

local EVENTS = {}
for w in string.gmatch("Triggered Activated Died PlayerAdded PlayerRemoving CharacterAdded OnServerEvent OnClientEvent DescendantAdded PromptGamePassPurchaseFinished RenderStepped Loaded", "%S+") do
	EVENTS[w] = true
end
local function sig(self, name)
	signalsOf[self][name] = signalsOf[self][name] or Signal()
	return signalsOf[self][name]
end
Engine.signal = sig

local methods = {}
local function newInstance(class)
	local real = rbx.Instance.new(class)
	local p = setmetatable({}, meta)
	realOf[p], signalsOf[p], extraOf[p], childrenOf[p] = real, {}, { refs = {}, attrs = {} }, {}
	return p
end
Engine.new = newInstance

local function setParent(self, parent)
	local old = parentOf[self]
	if old == parent then
		return
	end
	if extraOf[self].destroyed and parent then
		error("Parent verrouillé : instance détruite " .. self.Name)
	end
	if old then
		table.remove(childrenOf[old], table.find(childrenOf[old], self))
	end
	parentOf[self] = parent
	if parent then
		table.insert(childrenOf[parent], self)
		local a = parent
		while a do
			if signalsOf[a].DescendantAdded then
				a.DescendantAdded:Fire(self)
				for _, d in self:GetDescendants() do
					a.DescendantAdded:Fire(d)
				end
			end
			a = parentOf[a]
		end
	end
end

local REFS = { PrimaryPart = true, Adornee = true, Part0 = true, Part1 = true, Attachment0 = true, Attachment1 = true, CurrentCamera = true }
-- propriétés réelles, d'exécution seulement : { classe, valeur par défaut }
local RUNTIME = { Health = { "Humanoid", 100 }, AssemblyLinearVelocity = { "BasePart", rbx.Vector3.new() } }
meta.__index = function(self, k)
	if methods[k] then
		return methods[k]
	end
	if k == "Parent" then
		return parentOf[self]
	end
	local ex = extraOf[self]
	if ex[k] ~= nil then
		return ex[k]
	end
	if EVENTS[k] then
		return sig(self, k)
	end
	if REFS[k] then
		return ex.refs[k]
	end
	if RUNTIME[k] ~= nil and realOf[self]:IsA(RUNTIME[k][1]) then
		return if ex.refs[k] ~= nil then ex.refs[k] else RUNTIME[k][2]
	end
	if k == "Character" and self.ClassName == "Player" then
		return nil
	end
	local real = realOf[self]
	if k == "ClassName" then
		return real.ClassName
	end
	if k == "Position" and real:IsA("BasePart") then
		return real.CFrame.Position
	end
	for _, c in childrenOf[self] do
		if realOf[c].Name == k then
			return c
		end
	end
	local ok, v = pcall(function()
		return real[k]
	end)
	if not ok then
		error(`{k} n'est pas membre de {real.ClassName} "{real.Name}"`, 2)
	end
	return v
end
meta.__newindex = function(self, k, v)
	if extraOf[self].destroyed and k ~= "Parent" then
		-- autorisé par Roblox, sans effet
	end
	if k == "Parent" then
		return setParent(self, v)
	end
	local real = realOf[self]
	if REFS[k] or (RUNTIME[k] and real:IsA(RUNTIME[k][1])) then
		extraOf[self].refs[k] = v
		return
	end
	if extraOf[self][k] ~= nil or k == "ProcessReceipt" then
		extraOf[self][k] = v
		return
	end
	if k == "Position" and real:IsA("BasePart") then
		real.CFrame = rbx.CFrame.new(v) * real.CFrame.Rotation
		return
	end
	if type(v) == "number" and v ~= v then
		error("NaN dans " .. k)
	end
	local ok, err = pcall(function()
		real[k] = v
	end)
	if not ok then
		error(`{real.ClassName}.{k} = {tostring(v)} : {tostring(err)}`, 2)
	end
	local s = signalsOf[self]["~" .. k]
	if s then
		s:Fire()
	end
end
meta.__tostring = function(self)
	return realOf[self].Name
end

function methods:IsA(c) return realOf[self]:IsA(c) end
function methods:GetChildren() return table.clone(childrenOf[self]) end
function methods:GetDescendants()
	local out = {}
	local function rec(o)
		for _, c in childrenOf[o] do
			table.insert(out, c)
			rec(c)
		end
	end
	rec(self)
	return out
end
function methods:FindFirstChild(n)
	for _, c in childrenOf[self] do
		if realOf[c].Name == n then return c end
	end
	return nil
end
function methods:FindFirstChildOfClass(n)
	for _, c in childrenOf[self] do
		if realOf[c].ClassName == n then return c end
	end
	return nil
end
function methods:FindFirstAncestorOfClass(n)
	local a = parentOf[self]
	while a and realOf[a].ClassName ~= n do a = parentOf[a] end
	return a
end
function methods:WaitForChild(n, timeout)
	local start = Engine.now
	while true do
		local c = self:FindFirstChild(n)
		if c then return c end
		if Engine.now - start > (timeout or 20) then
			if not timeout then error("Infinite yield possible : " .. n) end
			return nil
		end
		task_.wait(0.05)
	end
end
function methods:Destroy()
	for _, c in table.clone(childrenOf[self]) do c:Destroy() end
	setParent(self, nil)
	extraOf[self].destroyed = true
	signalsOf[self] = {}
end
function methods:SetAttribute(n, v)
	if isProxy(v) or type(v) == "table" then error("type d'attribut invalide") end
	if extraOf[self].attrs[n] ~= v then
		extraOf[self].attrs[n] = v
		local s = signalsOf[self]["@" .. n]
		if s then s:Fire() end
	end
end
function methods:GetAttribute(n) return extraOf[self].attrs[n] end
function methods:GetAttributeChangedSignal(n) return sig(self, "@" .. n) end
function methods:GetPropertyChangedSignal(n) return sig(self, "~" .. n) end
-- Model
local function pivotPart(self) return if self:IsA("BasePart") then self else assert(self.PrimaryPart, "pas de PrimaryPart") end
function methods:GetPivot() return pivotPart(self).CFrame end
function methods:PivotTo(cf)
	local delta = cf * pivotPart(self).CFrame:Inverse()
	for _, d in self:GetDescendants() do
		if d:IsA("BasePart") then d.CFrame = delta * d.CFrame end
	end
end
function methods:ScaleTo(k)
	local pv = self:GetPivot()
	for _, d in self:GetDescendants() do
		if d:IsA("BasePart") then
			local rel = pv:Inverse() * d.CFrame
			d.Size = d.Size * k
			d.CFrame = pv * (rel.Rotation + rel.Position * k)
		end
	end
end
-- Humanoid / Sound / Player / Remotes
function methods:ChangeState() end
function methods:Play() end
function methods:Kick(msg) extraOf[self].kicked = msg; Engine.leave(self) end
function methods:IsFriendsWithAsync(id) return Engine.friends ~= nil and Engine.friends[id] == true end

local function checkSerializable(v, path)
	if isProxy(v) then return v end
	if type(v) == "table" then
		local str, num, max = false, 0, 0
		local out = {}
		for k, x in v do
			if type(k) == "number" then num += 1; max = math.max(max, k) else str = true end
			out[k] = checkSerializable(x, path .. "." .. tostring(k))
		end
		if (str and num > 0) or max ~= num then error("table mixte ou à trous envoyée au réseau : " .. path) end
		return out
	end
	if type(v) == "function" then error("fonction envoyée au réseau") end
	return v
end
local function pack(...)
	local t = table.pack(...)
	for i = 1, t.n do t[i] = checkSerializable(t[i], "arg" .. i) end
	return t
end
Engine.sent = {}
function methods:FireClient(player, ...)
	local t = pack(...)
	table.insert(Engine.sent, { to = player, remote = self.Name, args = t })
	if player == Engine.localPlayer then self.OnClientEvent:Fire(table.unpack(t, 1, t.n)) end
end
function methods:FireAllClients(...)
	for _, p in Engine.services.Players:GetPlayers() do self:FireClient(p, ...) end
end
function methods:FireServer(...)
	local t = pack(...)
	self.OnServerEvent:Fire(Engine.localPlayer, table.unpack(t, 1, t.n))
end

-- ---------- services ----------
local game_ = newInstance("DataModel")
local services = {}
Engine.services, Engine.game = services, game_
extraOf[game_].JobId = "job-A"
extraOf[game_].closers = {}
function methods:GetService(n)
	assert(self == game_)
	if not services[n] then
		services[n] = newInstance(n)
		services[n].Parent = game_
	end
	return services[n]
end
function methods:IsLoaded() return true end
function methods:BindToClose(f) table.insert(extraOf[game_].closers, f) end
local workspace_ = game_:GetService("Workspace")
extraOf[game_].Workspace = workspace_
local terrain = newInstance("Terrain")
terrain.Parent = workspace_
local function fill(material) assert(material.EnumType == rbx.Enum.Material or tostring(material):find("Material"), "matériau invalide") end
function methods:FillBlock(cf, size, material) assert(self == terrain and cf.Position and size.X > 0); fill(material) end
function methods:FillBall(pos, radius, material) assert(self == terrain and pos.X and radius > 0); fill(material) end
function methods:SetMaterialColor(material, color) assert(self == terrain and color.R); fill(material) end
function methods:GetServerTimeNow() return Engine.epoch + Engine.now end
-- propriétés réelles mais non sérialisées, absentes de la base de réflexion de Lune
extraOf[game_:GetService("UserInputService")].TouchEnabled = false
local cam = newInstance("Camera")
extraOf[cam].ViewportSize = rbx.Vector2.new(1280, 720)
workspace_.CurrentCamera = cam

local Players = game_:GetService("Players")
extraOf[Players].LocalPlayer = false
function methods:GetPlayers()
	local out = {}
	for _, c in childrenOf[Players] do
		if c:IsA("Player") then table.insert(out, c) end
	end
	return out
end
function methods:GetPlayerByUserId(id)
	for _, p in Players:GetPlayers() do
		if p.UserId == id then return p end
	end
	return nil
end
function methods:GetNameFromUserIdAsync(id) return "User" .. id end
function methods:IsStudio() return Engine.isStudio end
function methods:LogOnboardingFunnelStepEvent(p, step, name)
	assert(isProxy(p) and type(step) == "number" and type(name) == "string")
end
function methods:CanSendGameInviteAsync() return true end
function methods:PromptGameInvite() end
Engine.prompts, Engine.ownedPasses = {}, {}
function methods:PromptGamePassPurchase(p, id) table.insert(Engine.prompts, { "pass", p, id }) end
function methods:PromptProductPurchase(p, id) table.insert(Engine.prompts, { "product", p, id }) end
function methods:UserOwnsGamePassAsync(_, id) return Engine.ownedPasses[id] == true end
function methods:GetProductInfoAsync() return { PriceInRobux = 123 } end
function methods:Create(obj, info, goals)
	return {
		Play = function()
			task_.delay(info.Time, function()
				for k, v in goals do
					if not extraOf[obj].destroyed then obj[k] = v end
				end
			end)
		end,
	}
end

-- DataStore avec délai réseau et pannes simulables
Engine.db, Engine.dbDown = {}, false
local serde = require("@lune/serde")
local function store(name)
	local s = {}
	Engine.db[name] = Engine.db[name] or {}
	local db = Engine.db[name]
	function s:UpdateAsync(key, f)
		task_.wait(0.15)
		if Engine.dbDown then error("DataStore 503") end
		local new = f(if db[key] then serde.decode("json", db[key]) else nil)
		if new == nil then return nil end
		db[key] = serde.encode("json", new) -- échoue si non sérialisable
		return serde.decode("json", db[key])
	end
	function s:SetAsync(key, v)
		assert(v == math.floor(v))
		db[key] = v
	end
	function s:GetSortedAsync(_, n)
		local list = {}
		for k, v in db do table.insert(list, { key = k, value = v }) end
		table.sort(list, function(a, b) return a.value > b.value end)
		return { GetCurrentPage = function() return table.move(list, 1, math.min(n, #list), 1, {}) end }
	end
	return s
end
function methods:GetDataStore(n) return store(n) end
function methods:GetOrderedDataStore(n) return store(n) end

-- ---------- Random déterministe ----------
local Random_ = {}
Engine.seed = 42
function Random_.new(seed)
	local st = seed or Engine.seed
	local r = {}
	local function nxt()
		st = (st * 1103515245 + 12345) % 2147483648
		return st / 2147483648
	end
	for _ = 1, 3 do nxt() end
	function r:NextNumber(a, b) return if a then a + nxt() * (b - a) else nxt() end
	function r:NextInteger(a, b) return a + math.floor(nxt() * (b - a + 1)) end
	return r
end

-- ---------- chargement des scripts ----------
local env = {
	game = game_, workspace = workspace_, task = task_, Random = Random_,
	Instance = { new = function(class) return newInstance(class) end },
	TweenInfo = { new = function(t, style, dir) return { Time = t or 1, style, dir } end },
	warn = function(...) table.insert(Engine.warnings, tostring((...))) end,
	print = print,
	os = { clock = function() return Engine.now end, time = function() return math.floor(Engine.epoch + Engine.now) end },
	math = table.freeze(setmetatable({ random = function(a, b) return if a then 1 else 0.5 end }, { __index = math })),
}
for _, n in { "Vector3", "Vector2", "CFrame", "Color3", "UDim", "UDim2", "Enum", "NumberSequence", "NumberSequenceKeypoint", "ColorSequence", "NumberRange", "Rect" } do
	env[n] = rbx[n]
end
local cache = {}
env.require = function(mod)
	if not cache[mod] then
		cache[mod] = { extraOf[mod].fn() }
	end
	return cache[mod][1]
end
local sources = {}
local function addScripts(dir, folder)
	local kind = { [".server.luau"] = "Script", [".client.luau"] = "LocalScript" }
	for _, f in fs.readDir(dir) do
		local class, name = "ModuleScript", string.gsub(f, "%.luau$", "")
		for suffix, c in kind do
			if string.sub(f, -#suffix) == suffix then class, name = c, string.sub(f, 1, -#suffix - 1) end
		end
		local s = newInstance(class)
		s.Name = name
		s.Parent = folder
		local e = table.clone(env)
		e.script = s
		extraOf[s].fn = luau.load(luau.compile(fs.readFile(dir .. "/" .. f), { debugLevel = 2 }), { debugName = f, environment = e, injectGlobals = true })
		sources[f] = s
	end
end
local function folder(name, parent)
	local f = newInstance("Folder")
	f.Name = name
	f.Parent = parent
	return f
end
addScripts("src/shared", folder("Shared", game_:GetService("ReplicatedStorage")))
addScripts("src/server", folder("Server", game_:GetService("ServerScriptService")))
addScripts("src/client", folder("Client", newInstance("Folder")))
function Engine.run(file) task_.spawn(extraOf[sources[file]].fn) end
function Engine.module(file) return env.require(sources[file]) end

-- ---------- joueurs ----------
function Engine.join(id, name, isLocal, locale)
	local p = newInstance("Player")
	for k, v in { UserId = id, DisplayName = name, LocaleId = locale or "en-us", Character = false } do extraOf[p][k] = v end
	p.Name = name
	newInstance("Backpack").Parent = p
	newInstance("PlayerGui").Parent = p
	if isLocal then
		Engine.localPlayer = p
		extraOf[Players].LocalPlayer = p
	end
	p.Parent = Players
	Players.PlayerAdded:Fire(p)
	Engine.spawnChar(p)
	return p
end
function Engine.spawnChar(p)
	if p.Character then p.Character:Destroy() end
	local m = newInstance("Model")
	m.Name = p.Name
	for _, d in { { "HumanoidRootPart", 2, 2, 1, 3 }, { "Head", 1.2, 1.2, 1.2, 4.6 } } do
		local b = newInstance("Part")
		b.Name, b.Size, b.CFrame = d[1], rbx.Vector3.new(d[2], d[3], d[4]), rbx.CFrame.new(0, d[5], 205)
		b.Parent = m
	end
	newInstance("Attachment").Parent = m.HumanoidRootPart
	newInstance("Humanoid").Parent = m
	m.PrimaryPart = m.HumanoidRootPart
	m.Parent = workspace_
	extraOf[p].Character = m
	p.CharacterAdded:Fire(m)
end
function Engine.leave(p)
	Players.PlayerRemoving:Fire(p)
	if p.Character then p.Character:Destroy() end
	extraOf[p].Character = false
	p.Parent = nil
end

local walkers = {}
-- marche réelle à la vitesse du Humanoid ; `careful` = s'arrête quand le géant bouge
function Engine.walk(p, target, careful)
	walkers[p] = { target = target, careful = careful }
end
function Engine.walking(p) return walkers[p] ~= nil end

local RunService = game_:GetService("RunService")
function Engine.step(seconds, untilFn)
	local stop = Engine.now + seconds
	while Engine.now < stop do
		Engine.now += 1 / 30
		while true do
			local best
			for i, e in queue do
				if e.at <= Engine.now and (not best or e.at < queue[best].at or (e.at == queue[best].at and e.seq < queue[best].seq)) then best = i end
			end
			if not best then break end
			local e = table.remove(queue, best)
			resume(e.th, table.unpack(e.args, 1, e.args.n))
		end
		for p, w in walkers do
			local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
			if not root then
				walkers[p] = nil
			elseif not (w.careful and workspace_:GetAttribute("GiantState") ~= "Sleep" and root.Position.Z < 0) then
				local d = w.target - root.Position
				d = rbx.Vector3.new(d.X, 0, d.Z)
				local move = p.Character.Humanoid.WalkSpeed / 30
				if d.Magnitude <= move then
					p.Character:PivotTo(root.CFrame + d)
					walkers[p] = nil
				else
					p.Character:PivotTo(root.CFrame + d.Unit * move)
				end
			end
		end
		if signalsOf[RunService].RenderStepped then RunService.RenderStepped:Fire(1 / 30) end
		if untilFn and untilFn() then return true end
	end
	return false
end
function Engine.shutdown()
	for _, f in extraOf[game_].closers do task_.spawn(f) end
	Engine.step(5)
end

return Engine
