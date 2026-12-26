-- Le géant : sommeil -> avertissement -> réveil. L'état est diffusé via des attributs du Workspace.
local Shared = game:GetService("ReplicatedStorage").Shared
local Config = require(Shared.Config)
local Map = require(script.Parent.MapBuilder)
local Session = require(script.Parent.Session)
local CreatureService = require(script.Parent.CreatureService)

local G = Config.Giant
local Giant = { event = nil }
local rng = Random.new()
local state, since, noise, sleepFor = "Sleep", 0, 0, G.SleepMax
local sedatedUntil, forced = 0, false
local anchors = {}

local function set(new)
	state, since = new, os.clock()
	workspace:SetAttribute("GiantState", new)
	workspace:SetAttribute("GiantSince", workspace:GetServerTimeNow())
end

function Giant.start()
	noise, sleepFor = 0, rng:NextNumber(G.SleepMin, G.SleepMax)
	set("Sleep")
end

function Giant.state()
	return state
end

function Giant.addNoise(n)
	if state == "Sleep" and os.clock() > sedatedUntil then
		noise += n
	end
end

function Giant.wake()
	forced = true
	sedatedUntil = 0
end

function Giant.sedate(seconds)
	sedatedUntil = math.max(sedatedUntil, os.clock()) + seconds
	forced = false
	noise = 0
	if state ~= "Sleep" then
		Giant.start()
	end
end

function Giant.sendHome(s, reason)
	local root = Session.root(s.player)
	if not root then
		return
	end
	Session.Notify:FireAllClients("zap", root.Position, reason)
	local lost = CreatureService.drop(s)
	Session.toast(s.player, reason)
	if lost then
		Session.toast(s.player, "caughtLoot", lost)
	end
	Session.teleport(s.player, s.base.spawn)
end

function Giant.step(dt)
	local now = os.clock()
	local t = now - since
	if state == "Sleep" then
		if now < sedatedUntil then
			noise = 0
		else
			local factor = if Giant.event and Giant.event.sleep then Giant.event.sleep else 1
			noise += dt / (sleepFor * factor) * 100
		end
		if (noise >= 100 and t >= G.MinSleep) or forced then
			forced = false
			noise = 100
			set("Warn")
		end
		workspace:SetAttribute("Noise", math.floor(math.min(noise, 100)))
		workspace:SetAttribute("Sedated", now < sedatedUntil)
	elseif state == "Warn" then
		if t >= G.Warning then
			anchors = {}
			set("Awake")
		end
	elseif state == "Awake" then
		if t >= G.Awake then
			Giant.start()
		elseif t >= G.Grace then
			for player, s in Session.byPlayer do
				local root = Session.root(player)
				if root and Map.zoneAt(root.Position) > 0 then
					local flat = Vector3.new(root.Position.X, 0, root.Position.Z)
					local anchor = anchors[player]
					if not anchor then
						anchors[player] = flat
					elseif (flat - anchor).Magnitude > G.MoveTolerance then
						anchors[player] = nil
						Giant.sendHome(s, "caughtGiant")
					end
				else
					anchors[player] = nil
				end
			end
		end
	end
end

return Giant
