-- Headless Path of Building worker. Must be started with PoB's src/ folder as the
-- working directory, because PoB loads all its modules by relative path.
-- Protocol: one JSON request per stdin line, one JSON response per stdout line.

local protocolOut = io.stdout
print = function(...)
	local parts = { }
	for index = 1, select("#", ...) do
		parts[index] = tostring(select(index, ...))
	end
	io.stderr:write(table.concat(parts, "\t"), "\n")
end

local spikeDir = arg[0]:match("^(.*)[/\\]") or "."
package.path = "../runtime/lua/?.lua;../runtime/lua/?/init.lua;" .. package.path
package.cpath = spikeDir .. "/bin/?.dll"

local dkjson = require("dkjson")

local function respond(response)
	protocolOut:write(dkjson.encode(response), "\n")
	protocolOut:flush()
end

local function stripColorCodes(text)
	return (text:gsub("%^x%x%x%x%x%x%x", ""):gsub("%^%d", ""))
end

-- On a startup error HeadlessWrapper waits for Enter via io.read, which would block the protocol.
local originalRead = io.read
io.read = function() end
dofile("HeadlessWrapper.lua")
io.read = originalRead

if __mainObject__.promptMsg then
	respond({ ready = false, error = stripColorCodes(__mainObject__.promptMsg) })
	os.exit(1)
end

local function readFile(path)
	local file, openError = io.open(path, "rb")
	if not file then
		error("Cannot read build file: " .. openError, 0)
	end
	local content = file:read("*a")
	file:close()
	return content
end

local function isBetter(statData, diff)
	if statData.lowerIsBetter then
		return diff < 0
	end
	return diff > 0
end

-- Mirrors buildMode:CompareStatList, returning rows instead of tooltip lines.
local function compareStatList(statList, actor, baseOutput, compareOutput)
	local rows = { }
	for _, statData in ipairs(statList) do
		local isShownForSkill = not statData.flag or actor.mainSkill.activeEffect.statSet.skillFlags[statData.flag]
		if statData.stat and isShownForSkill and not statData.childStat and statData.stat ~= "SkillDPS" then
			local after = compareOutput[statData.stat] or 0
			local before = baseOutput[statData.stat] or 0
			local diff = after - before
			if statData.stat == "FullDPS" and not compareOutput[statData.stat] then
				diff = 0
			end
			local passesCondition = not statData.condFunc or statData.condFunc(after, compareOutput) or statData.condFunc(before, baseOutput)
			if math.abs(diff) > 0.001 and passesCondition then
				local displayScale = (statData.pc or statData.mod) and 100 or 1
				rows[#rows + 1] = {
					stat = statData.stat,
					label = stripColorCodes(statData.label),
					before = before * displayScale,
					after = after * displayScale,
					diff = diff * displayScale,
					percent = (statData.compPercent and before ~= 0 and after ~= 0) and (after / before * 100 - 100) or nil,
					better = isBetter(statData, diff),
				}
			end
		end
	end
	return rows
end

local function compareOutputs(baseOutput, compareOutput)
	local env = build.calcsTab.mainEnv
	local comparison = { player = compareStatList(build.displayStats, env.player, baseOutput, compareOutput) }
	if env.player.mainSkill.minion and baseOutput.Minion and compareOutput.Minion then
		comparison.minion = compareStatList(build.minionDisplayStats, env.minion, baseOutput.Minion, compareOutput.Minion)
	end
	return comparison
end

-- Same slot rules as ItemsTabClass:AddItemTooltip: only active slots of the current weapon set.
local function findCompareSlots(item)
	local itemsTab = build.itemsTab
	local weaponSet = build.calcsTab.mainEnv.weaponSet or itemsTab.activeItemSet.weaponSet
	local slots = { }
	for slotName, slot in pairs(itemsTab.slots) do
		local isInCurrentWeaponSet = not slot.weaponSet or slot.weaponSet == weaponSet
		local isVisible = slot.weaponSet or slot.shown()
		if itemsTab:IsItemValidForSlot(item, slotName) and not slot.inactive and isInCurrentWeaponSet and isVisible then
			slots[#slots + 1] = slot
		end
	end
	table.sort(slots, function(left, right) return left.slotName < right.slotName end)
	return slots
end

local function summariseBuild()
	local player = build.calcsTab.mainEnv.player
	local output = build.calcsTab.mainOutput
	return {
		name = build.buildName,
		className = build.spec.curClassName,
		ascendancy = build.spec.curAscendClassName,
		level = build.characterLevel,
		mainSkill = player.mainSkill and player.mainSkill.activeEffect.grantedEffect.name,
		stats = {
			fullDps = output.FullDPS,
			combinedDps = output.CombinedDPS,
			life = output.Life,
			energyShield = output.EnergyShield,
			totalEhp = output.TotalEHP,
		},
	}
end

local function loadBuild(request)
	local buildName = request.buildPath:match("([^/\\]+)%.xml$") or request.buildPath
	loadBuildFromXML(readFile(request.buildPath), buildName)
	if not build.calcsTab.mainOutput then
		error("PoB could not calculate this build", 0)
	end
	return { build = summariseBuild() }
end

local function requireLoadedBuild()
	if not build.calcsTab.mainOutput then
		error("No build loaded, send a load request first", 0)
	end
end

local function parseItem(itemText)
	local item = new("Item"):Item(itemText)
	if not item.base then
		error("PoB does not recognise this item's base type", 0)
	end
	item:NormaliseQuality()
	item:BuildModList()
	return item
end

-- Mirrors ItemsTabClass:EquipItemInSet: the build only recalculates on the next frame.
local function equipItem(request)
	requireLoadedBuild()
	local item = parseItem(request.itemText)
	local itemsTab = build.itemsTab
	local slot = itemsTab.slots[request.slot]
	if not slot or not itemsTab:IsItemValidForSlot(item, request.slot) then
		error("This item does not fit " .. tostring(request.slot), 0)
	end
	itemsTab:AddItem(item, true)
	slot:SetSelItemId(item.id)
	itemsTab:PopulateSlots()
	build.buildFlag = true
	runCallback("OnFrame")
	return { build = summariseBuild() }
end

local function compareItem(request)
	requireLoadedBuild()
	local item = parseItem(request.itemText)

	local itemsTab = build.itemsTab
	local calcFunc, baseOutput = build.calcsTab:GetMiscCalculator()
	local slotResults = { }
	for _, slot in ipairs(findCompareSlots(item)) do
		local replacedItem = itemsTab.items[slot.selItemId]
		local output = calcFunc({ repSlotName = slot.slotName, repItem = item })
		local comparison = compareOutputs(baseOutput, output)
		slotResults[#slotResults + 1] = {
			slot = slot.slotName,
			label = slot.label or slot.slotName,
			replacing = replacedItem and replacedItem.name or dkjson.null,
			player = comparison.player,
			minion = comparison.minion,
		}
	end
	return {
		item = { name = item.name, base = item.baseName, rarity = item.rarity, type = item.type },
		slots = slotResults,
	}
end

local handlers = { load = loadBuild, compare = compareItem, equip = equipItem }

local function handleLine(line)
	local request, _, decodeError = dkjson.decode(line)
	if type(request) ~= "table" then
		return { ok = false, error = "Invalid JSON request: " .. tostring(decodeError) }
	end
	local handler = handlers[request.cmd]
	if not handler then
		return { id = request.id, ok = false, error = "Unknown command: " .. tostring(request.cmd) }
	end
	local startedAt = os.clock()
	local succeeded, result = pcall(handler, request)
	if not succeeded then
		return { id = request.id, ok = false, error = tostring(result) }
	end
	result.id = request.id
	result.ok = true
	result.ms = math.floor((os.clock() - startedAt) * 1000)
	return result
end

respond({ ready = true })
for line in io.stdin:lines() do
	if line:match("%S") then
		respond(handleLine(line))
	end
end
