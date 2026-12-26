-- Sauvegarde : verrou de session (anti-duplication), réessais, sauvegarde auto.
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")

local Data = {}
local LOCK_EXPIRE = 900 -- un verrou plus vieux que ça vient d'un serveur planté
local store, memory

do
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore("PlayerData_v1")
	end)
	if ok then
		store = result
	end
end

local JOB = if game.JobId ~= "" then game.JobId else "studio"

function Data.default()
	return {
		cash = 0, pot = 0, speed = 0, rebirths = 0, earned = 0,
		creatures = {}, -- ["1"] = { id =, mut = } ; clés en texte pour un JSON stable
		index = {}, codes = {}, receipts = {},
		dailyDay = 0, dailyStreak = 0, tut = 0, played = 0, lastSeen = 0, starterGiven = false,
	}
end

local function fill(data)
	for k, v in Data.default() do
		if data[k] == nil then
			data[k] = v
		end
	end
	return data
end

local function useMemory()
	memory = memory or {}
	return memory
end

-- Renvoie data, ou nil + raison
function Data.load(userId, stillHere)
	local key = "u_" .. userId
	if memory or not store then
		if not RunService:IsStudio() then
			return nil, "datastore"
		end
		return fill(useMemory()[key] or {})
	end
	local reason = "datastore"
	for attempt = 1, 8 do
		if not stillHere() then
			return nil, "left"
		end
		local lockedBy
		local ok, result = pcall(function()
			return store:UpdateAsync(key, function(old)
				old = old or {}
				lockedBy = nil
				local lock = old.lock
				if lock and lock.job ~= JOB and os.time() - lock.time < LOCK_EXPIRE then
					lockedBy = lock.job
					return nil -- annule l'écriture
				end
				old.lock = { job = JOB, time = os.time() }
				old.data = old.data or {}
				return old
			end)
		end)
		if ok and result and not lockedBy then
			return fill(result.data)
		end
		if not ok and RunService:IsStudio() then
			warn("[Data] API DataStore inaccessible dans Studio : sauvegarde en mémoire. (" .. tostring(result) .. ")")
			return fill(useMemory()[key] or {})
		end
		reason = if lockedBy then "locked" else "datastore"
		task.wait(math.min(2 * attempt, 8))
	end
	return nil, reason
end

function Data.save(userId, data, release)
	local key = "u_" .. userId
	data.lastSeen = os.time()
	if memory or not store then
		if not RunService:IsStudio() then
			return false
		end
		useMemory()[key] = data
		return true
	end
	for attempt = 1, 4 do
		local lost = false
		local ok, err = pcall(function()
			store:UpdateAsync(key, function(old)
				old = old or {}
				if old.lock and old.lock.job ~= JOB then
					lost = true
					return nil -- un autre serveur a repris ce joueur : ne rien écraser
				end
				old.data = data
				old.lock = if release then nil else { job = JOB, time = os.time() }
				return old
			end)
		end)
		if ok then
			return not lost
		end
		warn("[Data] échec de sauvegarde (" .. attempt .. ") : " .. tostring(err))
		task.wait(attempt)
	end
	return false
end

return Data
