import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import {
  totalPlannerCharacterPreset,
  totalPlannerSkillPreset,
  totalPlannerStampCorePreset,
  totalPlannerStampSetPreset,
  totalPlannerWeaponPreset,
} from '../../context/AppStateContext'
import characterPack from '../../data/character-pack.json'
import defaultAppState from '../../data/default-app-state.json'
import defaultSettings from '../../data/default-settings.json'
import farmingRewards from '../../data/farming-rewards.json'
import { useCharacterCalculator } from '../../hooks/useCharacterCalculator'
import { useSkillCalculator } from '../../hooks/useSkillCalculator'
import { useStampCalculator } from '../../hooks/useStampCalculator'
import { useWeaponCalculator } from '../../hooks/useWeaponCalculator'
import type { CharacterState, ResourceColor, SkillState, StampState, WeaponState } from '../../types'
import { levelMilestones, skillLevels, skillTypes } from '../../utils/calculator'
import { MaterialIcon } from '../ui/MaterialIcon'
import { formatNumber } from '../../utils/formatter'
import { PillInput } from '../common/PillInput'
import { StatCard } from '../common/StatCard'
import { SelectField } from '../common/SelectField'
import { StampInputs } from '../stamp/StampInputs'
import { ConfirmDialog } from '../ui/ConfirmDialog'

type FarmingCategory = keyof typeof farmingRewards
type FarmingLevel = keyof (typeof farmingRewards)[FarmingCategory]
type FarmingRewardRow = { green: number; blue: number; purple: number; yellow: number; stamina: number }
type EctoplasmRewardRow = { value: number; stamina: number }
type KansRewardRow = { kans: number; stamina: number }
type FarmingRewardTable = Record<string, FarmingRewardRow>
type KansRewardTable = Record<string, KansRewardRow>
type DailyView = 'entry' | 'setup' | 'schedule'
type SetupMode = 'manual' | 'character-pack'
type PackType = 'character' | 'core' | 'set'
type PackDefinition = {
  id: string
  type: PackType
  name: string
  description: string
}

type ScheduleItem = {
  category: FarmingCategory
  color: ResourceColor
  farmLevel: string
  id: string
  name: string
  progressUnit?: 'item' | 'value' | 'farm'
  source: string
  target: number
  progress: number
}

type StoredSchedule = {
  schedule: ScheduleItem[]
  lastUpdated: string
  dailyStamina: number
}

type ExportResult = {
  data: string
  fileName: string
} | null

type ManualSelection = {
  category: FarmingCategory
  color: ResourceColor
  farmLevel: string
  target: number
}

const STORAGE_KEY = 'bsr-daily-farming-schedule'
const resourceColors: ResourceColor[] = ['green', 'blue', 'purple', 'yellow']
const autoConvertCategories: FarmingCategory[] = ['art', 'essence', 'hammer', 'ectoplasm']
const packDefinitions = characterPack.packs as PackDefinition[]

const categoryLabels: Record<FarmingCategory, string> = {
  art: 'Art',
  book: 'Book',
  card: 'Card',
  ectoplasm: 'Ectoplasm',
  essence: 'Essence',
  kans: 'Kans',
  hammer: 'Hammer',
  omamori: 'Omamori',
  tamahagane: 'Tamahagane',
}

function normalizeAmount(value: string, fallback: number) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return fallback
  return Math.max(0, Math.floor(amount))
}

function normalizeStamina(value: string | number, fallback: number) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return fallback
  return Math.max(0, Math.floor(amount))
}

function formatEstimatedDuration(days: number) {
  if (!Number.isFinite(days) || days <= 0) return 'Done'

  const totalHours = Math.max(1, Math.ceil(days * 24))
  const resultDays = Math.floor(totalHours / 24)
  const hours = totalHours % 24

  if (resultDays <= 0) return `${hours} hr`
  if (hours === 0) return `${resultDays} d`
  return `${resultDays} d ${hours} hr`
}

function readSavedSchedule(): { schedule: ScheduleItem[]; dailyStamina: number } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { schedule: [], dailyStamina: defaultAppState.extraInput.dailyStamina }

    const parsed = JSON.parse(raw) as Partial<StoredSchedule>
    return {
      schedule: Array.isArray(parsed.schedule) ? sanitizeImportedSchedule(parsed.schedule) : [],
      dailyStamina: readStoredDailyStamina(parsed.dailyStamina),
    }
  } catch {
    return { schedule: [], dailyStamina: defaultAppState.extraInput.dailyStamina }
  }
}

function createItemId(category: FarmingCategory, farmLevel: string, color: ResourceColor) {
  return `${category}_${farmLevel}_${color}`
}

function createFarmItemId(category: FarmingCategory, farmLevel: string) {
  return `${category}_${farmLevel}_farm`
}

function isAutoConvertCategory(category: FarmingCategory) {
  return autoConvertCategories.includes(category) && category !== 'ectoplasm'
}

type EctoplasmRewardTable = Record<string, EctoplasmRewardRow>

function getEctoplasmReward(farmLevel: string) {
  const reward = farmingRewards.ectoplasm as EctoplasmRewardTable
  const row = reward[farmLevel]
  return row?.value ?? 0
}

function toGreenEquivalent(values: Partial<Record<ResourceColor, number>>) {
  return (values.green ?? 0) + (values.blue ?? 0) * 3 + (values.purple ?? 0) * 9
}

function getGreenEquivalentReward(category: FarmingCategory, farmLevel: string) {
  if (category === 'ectoplasm') return getEctoplasmReward(farmLevel)
  const reward = farmingRewards[category]
  if (typeof reward !== 'object' || reward === null) return 0
  const row = (reward as FarmingRewardTable)[farmLevel]
  return row ? toGreenEquivalent(row as Partial<Record<ResourceColor, number>>) : 0
}

function createScheduleItem(category: FarmingCategory, farmLevel: string, color: ResourceColor, target: number, progress = 0): ScheduleItem {
  const reward = farmingRewards[category]
  if ((category as string) === 'kans') {
    const kansPerFarm = (farmingRewards.kans as unknown as KansRewardTable)[farmLevel]?.kans ?? 0
    return {
      category,
      color: 'green',
      farmLevel,
      id: createItemId(category, farmLevel, 'green'),
      name: 'Kans value',
      progressUnit: 'value',
      source: `Kans stage ${farmLevel} (${kansPerFarm} kans/farm)`,
      target,
      progress,
    }
  }
  const row = typeof reward === 'object' && reward !== null ? (reward as FarmingRewardTable)[farmLevel] : undefined
  if (!row) {
    return {
      category,
      color,
      farmLevel,
      id: createItemId(category, farmLevel, color),
      name: `${categoryLabels[category]} value`,
      progressUnit: 'value',
      source: `${categoryLabels[category]} stage ${farmLevel}`,
      target,
      progress,
    }
  }
  const isEctoplasm = category === 'ectoplasm'
  const normalizedColor = isEctoplasm ? 'green' : (isAutoConvertCategory(category) ? 'green' : color)
  const rewardAmount = isEctoplasm
    ? getEctoplasmReward(farmLevel)
    : isAutoConvertCategory(category)
      ? getGreenEquivalentReward(category, farmLevel)
      : (row[normalizedColor] ?? 0)
  const normalizedTarget = isEctoplasm ? target : (isAutoConvertCategory(category) ? toGreenEquivalent({ [color]: target }) : target)
  const normalizedProgress = isEctoplasm ? progress : (isAutoConvertCategory(category) ? toGreenEquivalent({ [color]: progress }) : progress)
  return {
    category,
    color: normalizedColor,
    farmLevel,
    id: createItemId(category, farmLevel, normalizedColor),
    name: isEctoplasm ? `${categoryLabels[category]} value` : `${categoryLabels[category]} value`,
    progressUnit: isEctoplasm ? 'value' : 'item',
    source: `${categoryLabels[category]} stage ${farmLevel} (${row.stamina} stamina, avg ${rewardAmount}${isAutoConvertCategory(category) || isEctoplasm ? ' value' : ''})`,
    target: normalizedTarget,
    progress: normalizedProgress,
  }
}

function calculateRewardExp(category: 'book' | 'tamahagane' | 'card', farmLevel: string) {
  const reward = (farmingRewards[category] as FarmingRewardTable)[farmLevel]
  const values = category === 'book'
    ? defaultSettings.books
    : category === 'card'
      ? defaultSettings.stamp.cardValues
      : defaultSettings.weapon.tamahaganeExp

  return resourceColors.reduce((total, color) => total + (reward?.[color] ?? 0) * values[color], 0)
}

function getRewardSummary(category: FarmingCategory, farmLevel: string, color: ResourceColor) {
  if (category === 'book' || category === 'tamahagane' || category === 'card') {
    return {
      amount: calculateRewardExp(category, farmLevel),
      unit: 'EXP/farm',
    }
  }

  if (category === 'kans') {
    return {
      amount: (farmingRewards.kans as unknown as KansRewardTable)[farmLevel]?.kans ?? 0,
      unit: 'kans/farm',
    }
  }

  const reward = (farmingRewards[category] as unknown as FarmingRewardTable)[farmLevel]
  return {
    amount: reward?.[color] ?? 0,
    unit: color,
  }
}

function createExpFarmScheduleItem(category: 'book' | 'tamahagane' | 'card', farmLevel: string, missingExp: number): ScheduleItem | null {
  const reward = (farmingRewards[category] as unknown as FarmingRewardTable)[farmLevel]
  const expPerFarm = calculateRewardExp(category, farmLevel)
  if (missingExp <= 0 || expPerFarm <= 0) return null

  return {
    category,
    color: 'yellow',
    farmLevel,
    id: createFarmItemId(category, farmLevel),
    name: `${categoryLabels[category]} farm`,
    progressUnit: 'farm',
    source: `${categoryLabels[category]} stage ${farmLevel} (${reward.stamina} stamina, avg ${expPerFarm} EXP/farm)`,
    target: Math.ceil(missingExp / expPerFarm),
    progress: 0,
  }
}

function createKansScheduleItem(farmLevel: string, missingKans: number): ScheduleItem | null {
  const kansRow = (farmingRewards.kans as unknown as KansRewardTable)[farmLevel]
  const kansPerFarm = kansRow?.kans ?? 0
  if (missingKans <= 0 || kansPerFarm <= 0) return null

  return {
    category: 'kans',
    color: 'green',
    farmLevel,
    id: createItemId('kans', farmLevel, 'green'),
    name: 'Kans value',
    progressUnit: 'value',
    source: `Kans stage ${farmLevel} (${kansRow?.stamina ?? 0} stamina, avg ${kansPerFarm} kans/farm)`,
    target: missingKans,
    progress: 0,
  }
}

function parseScheduleItemId(id: string) {
  const [category, farmLevel, color] = id.split('_') as [FarmingCategory | undefined, string | undefined, ResourceColor | undefined]
  const reward = category ? farmingRewards[category] : null
  if (!category || !farmLevel || !color) return null
  if (category === 'kans') return (farmingRewards.kans as unknown as KansRewardTable)[farmLevel] !== undefined ? { category, color, farmLevel } : null
  if (typeof reward !== 'object' || reward === null || !(farmLevel in reward)) return null
  return { category, color, farmLevel }
}

function getFarmRewardAmount(item: ScheduleItem) {
  if (item.progressUnit === 'farm') return 1
  if (item.category === 'kans') return (farmingRewards.kans as unknown as KansRewardTable)[item.farmLevel]?.kans ?? 0
  if (isAutoConvertCategory(item.category)) return getGreenEquivalentReward(item.category, item.farmLevel)

  // Handle ectoplasm which uses 'value' field instead of color-specific rewards
  if (item.category === 'ectoplasm') {
    const reward: EctoplasmRewardRow | undefined = (farmingRewards.ectoplasm as unknown as EctoplasmRewardTable)[item.farmLevel]
    return reward?.value ?? 0
  }

  const reward = (farmingRewards[item.category] as unknown as FarmingRewardTable | undefined)?.[item.farmLevel]
  return reward?.[item.color] ?? 0
}

function canUseFarmAddButton(item: ScheduleItem) {
  if (item.progressUnit === 'farm') return true
  return getFarmRewardAmount(item) > 0
}

function applyProgress(schedule: ScheduleItem[], id: string, amount: number, includeStageRewards = false) {
  const sourceItem = schedule.find((item) => item.id === id)
  if (!sourceItem) return { didApply: false, nextSchedule: schedule }

  const progressAmount = includeStageRewards && isAutoConvertCategory(sourceItem.category)
    ? getGreenEquivalentReward(sourceItem.category, sourceItem.farmLevel)
    : amount

  return {
    didApply: sourceItem.progress < sourceItem.target && progressAmount > 0,
    nextSchedule: schedule.map((item) =>
      item.id === id ? { ...item, progress: Math.min(item.target, item.progress + progressAmount) } : item,
    ),
  }
}

function mergeSchedule(current: ScheduleItem[], incoming: ScheduleItem[]) {
  return incoming.reduce<ScheduleItem[]>((merged, item) => {
    const existingItem = merged.find((entry) => entry.id === item.id)
    if (!existingItem) return [...merged, item]

    return merged.map((entry) =>
      entry.id === item.id
        ? {
            ...entry,
            name: item.name,
            source: item.source,
            target: entry.target + item.target,
            progress: 0,
          }
        : entry,
    )
  }, current)
}

function createStoredSchedule(schedule: ScheduleItem[], dailyStamina: number): StoredSchedule {
  return {
    schedule,
    lastUpdated: new Date().toLocaleString(),
    dailyStamina,
  }
}

function sanitizeImportedSchedule(schedule: unknown): ScheduleItem[] {
  if (!Array.isArray(schedule)) throw new Error('Invalid schedule')

  const sanitized: ScheduleItem[] = schedule.map((rawItem) => {
    const item = rawItem as Partial<ScheduleItem>
    const parsedId = parseScheduleItemId(String(item.id))
    const category = (String(item.category || parsedId?.category || 'book')) as FarmingCategory
    const color = (String(item.color || parsedId?.color || 'yellow')) as ResourceColor
    const farmLevel = String(item.farmLevel || parsedId?.farmLevel || '6')

    if (farmingRewards[category]?.[farmLevel as FarmingLevel]) {
      if ((item.progressUnit === 'farm' || String(item.id).endsWith('_farm')) && (category === 'book' || category === 'tamahagane' || category === 'card')) {
        const expFarmItem = createExpFarmScheduleItem(
          category,
          farmLevel,
          normalizeAmount(String(item.target), 0) * calculateRewardExp(category, farmLevel),
        )
        return expFarmItem
          ? {
              ...expFarmItem,
              target: normalizeAmount(String(item.target), expFarmItem.target),
              progress: normalizeAmount(String(item.progress), 0),
            }
          : createScheduleItem(category, farmLevel, color, normalizeAmount(String(item.target), 0), normalizeAmount(String(item.progress), 0))
      }

      return createScheduleItem(
        category,
        farmLevel,
        color,
        normalizeAmount(String(item.target), 0),
        normalizeAmount(String(item.progress), 0),
      )
    }

    return {
      category: 'book' as FarmingCategory,
      color: 'yellow' as ResourceColor,
      farmLevel: '6',
      id: String(item.id),
      name: String(item.name),
      source: String(item.source),
      target: normalizeAmount(String(item.target), 0),
      progress: normalizeAmount(String(item.progress), 0),
    }
  })

  return sanitized.reduce<ScheduleItem[]>((merged, item) => {
    const existingItem = merged.find((entry) => entry.id === item.id)
    if (!existingItem) return [...merged, item]

    return merged.map((entry) =>
      entry.id === item.id
        ? {
            ...entry,
            name: item.name,
            source: item.source,
            target: entry.target + item.target,
            progress: entry.progress + item.progress,
          }
        : entry,
    )
  }, [])
}

function readStoredDailyStamina(raw: unknown) {
  return normalizeStamina(raw as number, defaultAppState.extraInput.dailyStamina)
}

function createGreenValueScheduleItem(category: 'art' | 'essence' | 'hammer' | 'ectoplasm', farmLevel: string, target: number) {
  return target > 0 ? createScheduleItem(category, farmLevel, 'green', target) : null
}

type EntryViewProps = {
  importInput: React.ReactNode
  message: string
  onImportClick: () => void
  onLoad: () => void
  onSetup: () => void
}

const EntryView = memo(function EntryView({ importInput, message, onImportClick, onLoad, onSetup }: EntryViewProps) {
  return (
    <div className="overview-stack">
      <section className="overview-block">
        <div className="overview-block__header">
          <strong>Daily Schedule</strong>
          <span>Choose how to start before opening the main schedule.</span>
        </div>
        <div className="farming-choice-grid">
          <button type="button" className="schedule-launch-card" onClick={onLoad}>
            <small>Local storage</small>
            <strong>Load Data</strong>
            <span>Restore last saved schedule</span>
          </button>
          <button type="button" className="schedule-launch-card" onClick={onImportClick}>
            <small>Upload</small>
            <strong>Import Data</strong>
            <span>Load a JSON export</span>
          </button>
          <button type="button" className="schedule-launch-card" onClick={onSetup}>
            <small>Manual or pack</small>
            <strong>Choose Requirements</strong>
            <span>Start from manual setup or a character pack</span>
          </button>
        </div>
        {message && <p className="farming-hint">{message}</p>}
        {importInput}
      </section>
    </div>
  )
})

type ManualSetupProps = {
  availableColors: ResourceColor[]
  availableLevels: string[]
  selectedColor: ResourceColor
  selectedRewardAmount: number
  selectedRewardUnit: string
  selectedStamina: number
  dailyStamina: number
  selection: ManualSelection
  onGenerate: () => void
  onDailyStaminaChange: (value: number) => void
  onSelectionChange: (selection: Partial<ManualSelection>) => void
}

const ManualSetup = memo(function ManualSetup({
  availableColors,
  availableLevels,
  selectedColor,
  selectedRewardAmount,
  selectedRewardUnit,
  selectedStamina,
  dailyStamina,
  selection,
  onGenerate,
  onDailyStaminaChange,
  onSelectionChange,
}: ManualSetupProps) {
  return (
    <section className="overview-block">
      <div className="overview-block__header">
        <strong>Manual Setup</strong>
        <span>Rewards follow farming-rewards.json.</span>
      </div>
      <div className="control-grid">
        <label className="field">
          Farm level
          <select value={selection.farmLevel} onChange={(event) => onSelectionChange({ farmLevel: event.target.value })}>
            {availableLevels.map((availableLevel) => (
              <option key={availableLevel} value={availableLevel}>Level {availableLevel}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Material
          <select value={selection.category} onChange={(event) => onSelectionChange({ category: event.target.value as FarmingCategory })}>
            {(Object.keys(categoryLabels) as FarmingCategory[]).map((materialCategory) => (
              <option key={materialCategory} value={materialCategory}>{categoryLabels[materialCategory]}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Rarity
          <select value={selectedColor} onChange={(event) => onSelectionChange({ color: event.target.value as ResourceColor })}>
            {availableColors.map((availableColor) => (
              <option key={availableColor} value={availableColor}>{availableColor}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Target
          <input value={selection.target} min={0} type="number" onChange={(event) => onSelectionChange({ target: normalizeAmount(event.target.value, 0) })} />
        </label>
        <label className="field">
          Daily stamina
          <input value={dailyStamina} min={0} type="number" onChange={(event) => onDailyStaminaChange(normalizeStamina(event.target.value, dailyStamina))} />
        </label>
        <div className="farming-actions">
          <button type="button" className="mini-tab is-active" onClick={onGenerate}>
            Generate Schedule
          </button>
        </div>
      </div>
      <p className="farming-hint">
        Source: {categoryLabels[selection.category]} stage {selection.farmLevel}, {selectedStamina} stamina, average reward {selectedRewardAmount} {selectedRewardUnit}.
      </p>
    </section>
  )
})

type CharacterPackSetupProps = {
  characterState: CharacterState
  farmLevel: string
  farmLevels: string[]
  kansOwned: number
  packType: PackType
  selectedPackId: string | null
  skillState: SkillState
  stampCoreState: StampState
  stampSetState: StampState
  stampNexusMissing: number
  totalKansNeeded: number
  weaponState: WeaponState
  onCharacterChange: React.Dispatch<React.SetStateAction<CharacterState>>
  onFarmLevelChange: (farmLevel: string) => void
  onGenerate: () => void
  onKansOwnedChange: React.Dispatch<React.SetStateAction<number>>
  onSelectPack: (packId: string) => void
  onSkillChange: React.Dispatch<React.SetStateAction<SkillState>>
  onStampCoreChange: React.Dispatch<React.SetStateAction<StampState>>
  onStampSetChange: React.Dispatch<React.SetStateAction<StampState>>
  onWeaponChange: React.Dispatch<React.SetStateAction<WeaponState>>
}

const CharacterPackSetup = memo(function CharacterPackSetup({
  characterState,
  farmLevel,
  farmLevels,
  kansOwned,
  packType,
  selectedPackId,
  skillState,
  stampCoreState,
  stampSetState,
  stampNexusMissing,
  totalKansNeeded,
  weaponState,
  onCharacterChange,
  onFarmLevelChange,
  onGenerate,
  onKansOwnedChange,
  onSelectPack,
  onSkillChange,
  onStampCoreChange,
  onStampSetChange,
  onWeaponChange,
}: CharacterPackSetupProps) {
  return (
    <section className="overview-block">
      <div className="overview-block__header">
        <strong>Pack Setup</strong>
        <span>Pick Character, Core Stamp, or Set Stamp, then generate a schedule.</span>
      </div>
      <div className="farming-choice-grid">
        {packDefinitions.map((pack) => (
          <button
            key={pack.id}
            type="button"
            className={`schedule-pack-card ${selectedPackId === pack.id ? 'is-active' : ''}`}
            onClick={() => onSelectPack(pack.id)}
          >
            <small>{pack.description}</small>
            <strong>{pack.name}</strong>
            <span>Select preset</span>
          </button>
        ))}
      </div>
      {selectedPackId && (
        <>
          <div className="control-grid">
            <label className="field">
              Farm level
              <select value={farmLevel} onChange={(event) => onFarmLevelChange(event.target.value)}>
                {farmLevels.map((level) => (
                  <option key={level} value={level}>Level {level}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="farming-actions">
            <button type="button" className="mini-tab is-active" onClick={onGenerate}>
              Generate Schedule
            </button>
          </div>
          <div className="overview-stack">
            <section className="overview-block">
              <div className="overview-block__header">
                <strong>Kans Calculator</strong>
                <span>Total kans needed from the pack, minus the kans you own.</span>
              </div>
              <div className="overview-inline-stats">
                <StatCard label="Total Kans Needed" value={formatNumber(totalKansNeeded)} />
                <StatCard label="Owned Kans" value={formatNumber(kansOwned)} />
                <StatCard label="Missing Kans" value={formatNumber(Math.max(0, totalKansNeeded - kansOwned))} />
                {packType === 'set' && <StatCard label="Nexus Missing (unfarmable)" value={formatNumber(stampNexusMissing)} />}
              </div>
              <div className="token-grid">
                <PillInput label="Kans owned" color="yellow" value={kansOwned} onChange={onKansOwnedChange} />
              </div>
              <p className="farming-hint">Formula: pack kans requirement − owned kans = kans added to the schedule.</p>
            </section>
            {packType === 'character' ? (
              <>
                <CharacterPlannerInputs state={characterState} onChange={onCharacterChange} />
                <WeaponPlannerInputs state={weaponState} onChange={onWeaponChange} />
                <SkillPlannerInputs state={skillState} onChange={onSkillChange} />
              </>
            ) : (
              <section className="overview-block">
                <div className="overview-block__header">
                  <strong>{packType === 'core' ? 'Core Stamp input' : 'Set Stamp input'}</strong>
                  <span>Same inputs as Stamp in Total Planner.</span>
                </div>
                <StampInputs
                  kind={packType}
                  state={packType === 'core' ? stampCoreState : stampSetState}
                  onChange={packType === 'core' ? onStampCoreChange : onStampSetChange}
                />
              </section>
            )}
          </div>
        </>
      )}
    </section>
  )
})

type CharacterPlannerInputsProps = {
  state: CharacterState
  onChange: React.Dispatch<React.SetStateAction<CharacterState>>
}

const CharacterPlannerInputs = memo(function CharacterPlannerInputs({ state, onChange }: CharacterPlannerInputsProps) {
  return (
    <section className="overview-block">
      <div className="overview-block__header">
        <strong>Character input</strong>
        <span>Same inputs as Character in Total Planner.</span>
      </div>
      <div className="control-grid">
        <SelectField label="Current level" value={state.current} options={levelMilestones.slice(0, -1)} onChange={(value) => onChange((prev) => ({ ...prev, current: Number(value) }))} />
        <SelectField label="Target level" value={state.target} options={levelMilestones.slice(1)} onChange={(value) => onChange((prev) => ({ ...prev, target: Number(value) }))} />
      </div>
      <div className="token-grid">
        <PillInput label="Green books" color="green" value={state.ownedBooks.green} onChange={(value) => onChange((prev) => ({ ...prev, ownedBooks: { ...prev.ownedBooks, green: value } }))} />
        <PillInput label="Blue books" color="blue" value={state.ownedBooks.blue} onChange={(value) => onChange((prev) => ({ ...prev, ownedBooks: { ...prev.ownedBooks, blue: value } }))} />
        <PillInput label="Purple books" color="purple" value={state.ownedBooks.purple} onChange={(value) => onChange((prev) => ({ ...prev, ownedBooks: { ...prev.ownedBooks, purple: value } }))} />
        <PillInput label="Yellow books" color="yellow" value={state.ownedBooks.yellow} onChange={(value) => onChange((prev) => ({ ...prev, ownedBooks: { ...prev.ownedBooks, yellow: value } }))} />
        <PillInput label="Green essence" color="green" value={state.ownedEssences.green} onChange={(value) => onChange((prev) => ({ ...prev, ownedEssences: { ...prev.ownedEssences, green: value } }))} />
        <PillInput label="Blue essence" color="blue" value={state.ownedEssences.blue} onChange={(value) => onChange((prev) => ({ ...prev, ownedEssences: { ...prev.ownedEssences, blue: value } }))} />
        <PillInput label="Purple essence" color="purple" value={state.ownedEssences.purple} onChange={(value) => onChange((prev) => ({ ...prev, ownedEssences: { ...prev.ownedEssences, purple: value } }))} />
      </div>
    </section>
  )
})

type WeaponPlannerInputsProps = {
  state: WeaponState
  onChange: React.Dispatch<React.SetStateAction<WeaponState>>
}

const WeaponPlannerInputs = memo(function WeaponPlannerInputs({ state, onChange }: WeaponPlannerInputsProps) {
  return (
    <section className="overview-block">
      <div className="overview-block__header">
        <strong>Weapon input</strong>
        <span>Same inputs as Weapon in Total Planner.</span>
      </div>
      <div className="control-grid">
        <SelectField label="Current level" value={state.current} options={levelMilestones.slice(0, -1)} onChange={(value) => onChange((prev) => ({ ...prev, current: Number(value) }))} />
        <SelectField label="Target level" value={state.target} options={levelMilestones.slice(1)} onChange={(value) => onChange((prev) => ({ ...prev, target: Number(value) }))} />
      </div>
      <div className="token-grid">
        <PillInput label="Green tamahagane" color="green" value={state.ownedTamahagane.green} onChange={(value) => onChange((prev) => ({ ...prev, ownedTamahagane: { ...prev.ownedTamahagane, green: value } }))} />
        <PillInput label="Blue tamahagane" color="blue" value={state.ownedTamahagane.blue} onChange={(value) => onChange((prev) => ({ ...prev, ownedTamahagane: { ...prev.ownedTamahagane, blue: value } }))} />
        <PillInput label="Purple tamahagane" color="purple" value={state.ownedTamahagane.purple} onChange={(value) => onChange((prev) => ({ ...prev, ownedTamahagane: { ...prev.ownedTamahagane, purple: value } }))} />
        <PillInput label="Yellow tamahagane" color="yellow" value={state.ownedTamahagane.yellow} onChange={(value) => onChange((prev) => ({ ...prev, ownedTamahagane: { ...prev.ownedTamahagane, yellow: value } }))} />
        <PillInput label="Green hammer" color="green" value={state.ownedHammers.green} onChange={(value) => onChange((prev) => ({ ...prev, ownedHammers: { ...prev.ownedHammers, green: value } }))} />
        <PillInput label="Blue hammer" color="blue" value={state.ownedHammers.blue} onChange={(value) => onChange((prev) => ({ ...prev, ownedHammers: { ...prev.ownedHammers, blue: value } }))} />
        <PillInput label="Purple hammer" color="purple" value={state.ownedHammers.purple} onChange={(value) => onChange((prev) => ({ ...prev, ownedHammers: { ...prev.ownedHammers, purple: value } }))} />
      </div>
    </section>
  )
})

type SkillPlannerInputsProps = {
  state: SkillState
  onChange: React.Dispatch<React.SetStateAction<SkillState>>
}

const SkillPlannerInputs = memo(function SkillPlannerInputs({ state, onChange }: SkillPlannerInputsProps) {
  return (
    <section className="overview-block">
      <div className="overview-block__header">
        <strong>Skill input</strong>
        <span>Same inputs as Skill in Total Planner.</span>
      </div>
      <div className="control-grid">
        <SelectField label="Current level" value={state.current} options={skillLevels.slice(0, -1)} onChange={(value) => onChange((prev) => ({ ...prev, current: Number(value) }))} />
        <SelectField label="Target level" value={state.target} options={skillLevels.slice(1)} onChange={(value) => onChange((prev) => ({ ...prev, target: Number(value) }))} />
      </div>
      <div className="toggle-grid">
        {skillTypes.map((type) => {
          const isActive = state.selectedTypes.includes(type)
          return (
            <button key={type} type="button" className={`toggle-card ${isActive ? 'is-active' : ''}`} onClick={() => onChange((prev) => ({ ...prev, selectedTypes: isActive ? prev.selectedTypes.filter((item) => item !== type) : [...prev.selectedTypes, type] }))}>
              {type}
            </button>
          )
        })}
      </div>
      <div className="token-grid">
        <PillInput label="Green art" color="green" value={state.ownedArts.green} onChange={(value) => onChange((prev) => ({ ...prev, ownedArts: { ...prev.ownedArts, green: value } }))} />
        <PillInput label="Blue art" color="blue" value={state.ownedArts.blue} onChange={(value) => onChange((prev) => ({ ...prev, ownedArts: { ...prev.ownedArts, blue: value } }))} />
        <PillInput label="Purple art" color="purple" value={state.ownedArts.purple} onChange={(value) => onChange((prev) => ({ ...prev, ownedArts: { ...prev.ownedArts, purple: value } }))} />
        <PillInput label="Omamori owned" color="yellow" value={state.ownedOmamori} onChange={(value) => onChange((prev) => ({ ...prev, ownedOmamori: value }))} />
      </div>
      <div className="passive-grid">
        {(['passive1', 'passive2', 'passive3'] as const).map((passiveKey, index) => (
          <article key={passiveKey} className="passive-card">
            <div className="passive-card__header">
              <p className="section-tag">Passive {index + 1}</p>
              <strong>{`Boost ${index + 1}`}</strong>
            </div>
            <div className="control-grid passive-card__controls">
              <SelectField label="Current" value={state.passiveLevels[passiveKey].current} options={[0, 1, 2, 3]} onChange={(value) => onChange((prev) => ({ ...prev, passiveLevels: { ...prev.passiveLevels, [passiveKey]: { ...prev.passiveLevels[passiveKey], current: Number(value) } } }))} />
              <SelectField label="Target" value={state.passiveLevels[passiveKey].target} options={[1, 2, 3]} onChange={(value) => onChange((prev) => ({ ...prev, passiveLevels: { ...prev.passiveLevels, [passiveKey]: { ...prev.passiveLevels[passiveKey], target: Number(value) } } }))} />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
})

type SetupViewProps = {
  availableColors: ResourceColor[]
  availableLevels: string[]
  isManualAutoConvertCategory: boolean
  characterFarmLevel: string
  dailyStamina: number
  kansOwned: number
  packType: PackType
  selectedPackId: string | null
  stampCoreState: StampState
  stampNexusMissing: number
  stampSetState: StampState
  totalKansNeeded: number
  manualSelection: ManualSelection
  selectedColor: ResourceColor
  selectedRewardAmount: number
  selectedRewardUnit: string
  selectedStamina: number
  setupMode: SetupMode
  characterState: CharacterState
  skillState: SkillState
  weaponState: WeaponState
  onBack: () => void
  onCharacterChange: React.Dispatch<React.SetStateAction<CharacterState>>
  onCharacterFarmLevelChange: (farmLevel: string) => void
  onDailyStaminaChange: (value: number) => void
  onGenerateCharacterPack: () => void
  onGenerateManual: () => void
  onKansOwnedChange: React.Dispatch<React.SetStateAction<number>>
  onManualSelectionChange: (selection: Partial<ManualSelection>) => void
  onSelectPack: (packId: string) => void
  onSetupModeChange: (mode: SetupMode) => void
  onSkillChange: React.Dispatch<React.SetStateAction<SkillState>>
  onStampCoreChange: React.Dispatch<React.SetStateAction<StampState>>
  onStampSetChange: React.Dispatch<React.SetStateAction<StampState>>
  onWeaponChange: React.Dispatch<React.SetStateAction<WeaponState>>
}

const SetupView = memo(function SetupView(props: SetupViewProps) {
  return (
    <div className="overview-stack">
      <section className="overview-block">
        <div className="overview-block__header">
          <strong>Choose Requirements</strong>
          <span>Set up manually or generate from a pack.</span>
        </div>
        <div className="farming-toolbar">
          <button type="button" className={`mini-tab ${props.setupMode === 'manual' ? 'is-active' : ''}`} onClick={() => props.onSetupModeChange('manual')}>
            Manual Setup
          </button>
          <button type="button" className={`mini-tab ${props.setupMode === 'character-pack' ? 'is-active' : ''}`} onClick={() => props.onSetupModeChange('character-pack')}>
            Pack Setup
          </button>
          <button type="button" className="mini-tab" onClick={props.onBack}>
            Back
          </button>
        </div>
        <div className="control-grid">
          <label className="field">
            Daily stamina
            <input
              value={props.dailyStamina}
              min={0}
              type="number"
              onChange={(event) => props.onDailyStaminaChange(normalizeStamina(event.target.value, props.dailyStamina))}
            />
          </label>
        </div>
      </section>

      {props.setupMode === 'manual' ? (
        <ManualSetup
          availableColors={props.availableColors}
          availableLevels={props.availableLevels}
          selectedColor={props.selectedColor}
          selectedRewardAmount={props.selectedRewardAmount}
          selectedRewardUnit={props.selectedRewardUnit}
          selectedStamina={props.selectedStamina}
          dailyStamina={props.dailyStamina}
          selection={props.manualSelection}
          onGenerate={props.onGenerateManual}
          onDailyStaminaChange={props.onDailyStaminaChange}
          onSelectionChange={props.onManualSelectionChange}
        />
      ) : (
        <CharacterPackSetup
          characterState={props.characterState}
          farmLevel={props.characterFarmLevel}
          farmLevels={props.availableLevels}
          kansOwned={props.kansOwned}
          packType={props.packType}
          selectedPackId={props.selectedPackId}
          skillState={props.skillState}
          stampCoreState={props.stampCoreState}
          stampSetState={props.stampSetState}
          stampNexusMissing={props.stampNexusMissing}
          totalKansNeeded={props.totalKansNeeded}
          weaponState={props.weaponState}
          onCharacterChange={props.onCharacterChange}
          onFarmLevelChange={props.onCharacterFarmLevelChange}
          onGenerate={props.onGenerateCharacterPack}
          onKansOwnedChange={props.onKansOwnedChange}
          onSelectPack={props.onSelectPack}
          onSkillChange={props.onSkillChange}
          onStampCoreChange={props.onStampCoreChange}
          onStampSetChange={props.onStampSetChange}
          onWeaponChange={props.onWeaponChange}
        />
      )}
    </div>
  )
})

type ScheduleViewProps = {
  exportResult: ExportResult
  importInput: React.ReactNode
  message: string
  isMobileView: boolean
  dailyStamina: number
  schedule: ScheduleItem[]
  onCloseExportResult: () => void
  onEntry: () => void
  onExport: () => void
  onImportClick: () => void
  onLoad: () => void
  onRemove: (id: string) => void
  onReset: () => void
  onSave: () => void
  onSetup: () => void
  onTargetEdit: (id: string) => void
  onUpdateProgress: (id: string, amount: number, includeStageRewards?: boolean) => void
  onUpdateCard: (id: string) => void
  onShareExport: () => void
}

const ScheduleView = memo(function ScheduleView({
  exportResult,
  importInput,
  message,
  isMobileView,
  dailyStamina,
  schedule,
  onCloseExportResult,
  onEntry,
  onExport,
  onImportClick,
  onLoad,
  onRemove,
  onReset,
  onSave,
  onSetup,
  onTargetEdit,
  onUpdateProgress,
  onUpdateCard,
  onShareExport,
}: ScheduleViewProps) {
  const exportDate = new Date().toISOString().split('T')[0]

  return (
    <div className="overview-stack">
      <section className="overview-block">
        <div className="overview-block__header">
          <strong>Daily progress</strong>
          <span>Progress does not reset automatically. Save to persist it to local storage.</span>
        </div>
        <div className="farming-toolbar">
          <button type="button" className="mini-tab" onClick={onEntry}>Entry</button>
          <button type="button" className="mini-tab" onClick={onSetup}>Add Requirements</button>
          <button type="button" className="mini-tab" onClick={onReset}>Reset</button>
          <button type="button" className="mini-tab" onClick={onSave}>Save</button>
          <button type="button" className="mini-tab" onClick={onLoad}>Load</button>
          <button type="button" className="mini-tab" onClick={onExport}>Export</button>
          <button type="button" className="mini-tab" onClick={onImportClick}>Import</button>
          {importInput}
        </div>
        {message && <p className="farming-hint">{message}</p>}
        {exportResult && (
          <div className="farming-export-actions" role="status">
            <div>
              <strong>File saved to device storage</strong>
              <span>{exportResult.fileName}</span>
              {isMobileView && <span>Location: Documents/bsr-calc/Exports/{exportDate}/{exportResult.fileName}</span>}
            </div>
            <div className="farming-actions">
              {!isMobileView && (
                <button type="button" className="mini-tab is-active" onClick={onShareExport}>Share</button>
              )}
              <button type="button" className="mini-tab" onClick={onCloseExportResult}>OK</button>
            </div>
          </div>
        )}
        <div className="farming-list">
          {schedule.length === 0 && <div className="coming-soon">No farming targets yet.</div>}
          {schedule.map((item) => (
            <ScheduleCard
              key={item.id}
              item={item}
              dailyStamina={dailyStamina}
              onRemove={onRemove}
              onTargetEdit={onTargetEdit}
              onUpdateProgress={onUpdateProgress}
              onUpdateCard={onUpdateCard}
            />
          ))}
        </div>
      </section>
    </div>
  )
})

type ScheduleCardProps = {
  item: ScheduleItem
  dailyStamina: number
  onRemove: (id: string) => void
  onTargetEdit: (id: string) => void
  onUpdateProgress: (id: string, amount: number, includeStageRewards?: boolean) => void
  onUpdateCard?: (id: string) => void
}

const ScheduleCard = memo(function ScheduleCard({ item, dailyStamina, onRemove, onTargetEdit, onUpdateProgress, onUpdateCard }: ScheduleCardProps) {
  const progressPercent = item.target === 0 ? 100 : Math.min(100, Math.round((item.progress / item.target) * 100))
  const canAddProgress = canUseFarmAddButton(item)
  const progressUnitLabel = item.progressUnit === 'farm' ? ' farm' : ''
  const customRewardAmount = getFarmRewardAmount(item)
  const remainingTarget = Math.max(0, item.target - item.progress)
  const perRunAmount = Math.max(0, customRewardAmount)
  const remainingClicks = perRunAmount > 0 ? Math.ceil(remainingTarget / perRunAmount) : 0
  const staminaPerRun = (farmingRewards[item.category] as unknown as FarmingRewardTable | KansRewardTable)?.[item.farmLevel]?.stamina ?? 0
  const remainingStamina = remainingClicks * staminaPerRun
  const estimatedDays = dailyStamina > 0 ? remainingStamina / dailyStamina : Number.POSITIVE_INFINITY
  const estimateLabel = remainingClicks === 0
    ? 'Done'
    : dailyStamina > 0
      ? formatEstimatedDuration(estimatedDays)
      : 'Set daily stamina'

  // Calculate total EXP required for card farms
  const totalExpRequired = item.category === 'card' && item.progressUnit === 'farm'
    ? Math.ceil(item.target) * calculateRewardExp('card', item.farmLevel)
    : 0

  return (
    <article className="farming-card">
      <div className="farming-card__header">
        <div className="farming-card__title-row">
          <MaterialIcon
            type={item.category}
            rarity={item.category === 'kans' ? 'neutral' : item.color}
            size="md"
          />
          <div className="farming-card__title-copy">
            <strong>{item.name} </strong>
            <span>{item.source}</span>
          </div>
        </div>
        <button type="button" className="mini-tab mini-tab--danger" onClick={() => onRemove(item.id)}>Remove</button>
      </div>
      <div className="farming-progress" aria-label={`${item.name} progress ${progressPercent}%`}>
        <span style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="farming-card__details">
        <span>{formatNumber(item.progress)} / {formatNumber(item.target)}{progressUnitLabel}</span>
        {totalExpRequired > 0 && <span>Total EXP needed: {formatNumber(totalExpRequired)}</span>}
        <span>Runs left {formatNumber(remainingClicks)} · Estimate {estimateLabel}</span>
      </div>
      <div className="farming-card__actions">
        <div className="farming-card__buttons">
          {canAddProgress && (
            <>
              <button type="button" className="mini-tab" onClick={() => onUpdateProgress(item.id, 1)}>+1</button>
              {item.progressUnit !== 'farm' && (
                <button type="button" className="mini-tab" onClick={() => onUpdateProgress(item.id, customRewardAmount, true)}>+Custom ({formatNumber(customRewardAmount)})</button>
              )}
              {item.category === 'card' && (
                <button type="button" className="mini-tab" onClick={() => onUpdateCard && onUpdateCard(item.id)}>Update Card</button>
              )}
            </>
          )}
        </div>
        <button type="button" className="mini-tab" onClick={() => onTargetEdit(item.id)}>Edit target</button>
      </div>
    </article>
  )
})

export function DailyScheduleContent() {
  const [view, setView] = useState<DailyView>('entry')
  const [isMobileView, setIsMobileView] = useState(false)
  const [setupMode, setSetupMode] = useState<SetupMode>(defaultAppState.extraInput.setupMode as SetupMode)
  const [manualSelection, setManualSelection] = useState<ManualSelection>(defaultAppState.extraInput.manualSelection as ManualSelection)
  const [characterFarmLevel, setCharacterFarmLevel] = useState(defaultAppState.extraInput.characterFarmLevel)
  const [dailyStamina, setDailyStamina] = useState(defaultAppState.extraInput.dailyStamina)
  const [schedule, setSchedule] = useState<ScheduleItem[]>([])
  const [selectedPackId, setSelectedPackId] = useState<string | null>(defaultAppState.extraInput.selectedPackId)
  const [packCharacterState, setPackCharacterState] = useState(totalPlannerCharacterPreset)
  const [packWeaponState, setPackWeaponState] = useState(totalPlannerWeaponPreset)
  const [packSkillState, setPackSkillState] = useState(totalPlannerSkillPreset)
  const [packCoreStampState, setPackCoreStampState] = useState(totalPlannerStampCorePreset)
  const [packSetStampState, setPackSetStampState] = useState(totalPlannerStampSetPreset)
  const [packKansOwned, setPackKansOwned] = useState(defaultAppState.extraInput.packKansOwned)
  const [message, setMessage] = useState('')
  const [exportResult, setExportResult] = useState<ExportResult>(null)
  const [pendingRemoval, setPendingRemoval] = useState<ScheduleItem | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const packCharacterResult = useCharacterCalculator(packCharacterState)
  const packWeaponResult = useWeaponCalculator(packWeaponState)
  const packSkillResult = useSkillCalculator(packSkillState)
  const packCoreStampResult = useStampCalculator('core', packCoreStampState)
  const packSetStampResult = useStampCalculator('set', packSetStampState)
  const selectedPack = useMemo(() => packDefinitions.find((pack) => pack.id === selectedPackId), [selectedPackId])
  const packType: PackType = selectedPack?.type ?? 'character'
  const stampNexusMissing = packType === 'set' ? packSetStampResult.nexusMissing : 0
  const totalKansNeeded = useMemo(() => {
    if (packType === 'core') return packCoreStampResult.kans
    if (packType === 'set') return packSetStampResult.kans

    return packCharacterResult.levelKans + packCharacterResult.ascensionKans + packWeaponResult.ascension + packSkillResult.totals.kans + packSkillResult.passiveTotalKans
  }, [
    packCharacterResult.ascensionKans,
    packCharacterResult.levelKans,
    packCoreStampResult.kans,
    packSetStampResult.kans,
    packSkillResult.passiveTotalKans,
    packSkillResult.totals.kans,
    packType,
    packWeaponResult.ascension,
  ])

  const availableLevels = useMemo(() => Object.keys(farmingRewards[manualSelection.category]), [manualSelection.category])
  const selectedFarmLevel = availableLevels.includes(manualSelection.farmLevel) ? manualSelection.farmLevel : availableLevels[0] ?? '1'
  const selectedRewardBase = farmingRewards[manualSelection.category]
  const selectedKansReward = manualSelection.category === 'kans'
    ? (farmingRewards.kans as unknown as KansRewardTable)[selectedFarmLevel]?.kans
      ?? (farmingRewards.kans as unknown as KansRewardTable)[availableLevels[0]]?.kans
      ?? 0
    : 0
  const selectedReward = typeof selectedRewardBase === 'object' && selectedRewardBase !== null
    ? (selectedRewardBase as unknown as FarmingRewardTable)[selectedFarmLevel] ?? (selectedRewardBase as unknown as FarmingRewardTable)[availableLevels[0]]
    : undefined
  const isManualAutoConvertCategory = isAutoConvertCategory(manualSelection.category)
  const availableColors = useMemo<ResourceColor[]>(
    () => manualSelection.category === 'kans'
      ? ['green']
      : isManualAutoConvertCategory
        ? ['green', 'blue', 'purple']
        : resourceColors.filter((resourceColor) => (selectedReward?.[resourceColor] ?? 0) > 0),
    [isManualAutoConvertCategory, manualSelection.category, selectedReward],
  )
  const selectedColor: ResourceColor = availableColors.includes(manualSelection.color) ? manualSelection.color : availableColors[0] ?? 'green'
  const selectedRewardSummary = manualSelection.category === 'kans'
    ? { amount: selectedKansReward, unit: 'kans/farm' }
    : getRewardSummary(manualSelection.category, selectedFarmLevel, selectedColor)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 960px)')
    const updateMobileView = () => setIsMobileView(mediaQuery.matches)

    updateMobileView()
    mediaQuery.addEventListener('change', updateMobileView)

    return () => mediaQuery.removeEventListener('change', updateMobileView)
  }, [])

  const openImportDialog = useCallback(() => importInputRef.current?.click(), [])
  const goToEntry = useCallback(() => setView('entry'), [])
  const goToSetup = useCallback(() => setView('setup'), [])

  const saveSchedule = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(createStoredSchedule(schedule, dailyStamina)))
      setMessage('Schedule saved.')
    } catch {
      setMessage('Save failed. Storage is not available.')
    }
  }, [dailyStamina, schedule])

  const loadFromStorage = useCallback(() => {
    const saved = readSavedSchedule()
    setSchedule(saved.schedule)
    setDailyStamina(saved.dailyStamina)
    setView('schedule')
    setMessage(saved.schedule.length > 0 ? 'Schedule loaded.' : 'No saved data found.')
  }, [])

  const importSchedule = useCallback(async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<StoredSchedule>
      setSchedule(sanitizeImportedSchedule(parsed.schedule))
      setDailyStamina(readStoredDailyStamina(parsed.dailyStamina))
      setView('schedule')
      setMessage('Schedule imported.')
    } catch {
      setMessage('Import failed. File must contain valid schedule JSON.')
    } finally {
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }, [])

  const importInput = (
    <input
      ref={importInputRef}
      className="visually-hidden"
      type="file"
      accept=".json,application/json"
      onChange={(event) => {
        const file = event.target.files?.[0]
        if (file) void importSchedule(file)
      }}
    />
  )

  const exportSchedule = useCallback(async () => {
    try {
      const data = JSON.stringify(createStoredSchedule(schedule, dailyStamina), null, 2)

      if (Capacitor.isNativePlatform()) {
        const date = new Date().toISOString().split('T')[0]
        const fileName = `schadule-${Date.now()}.json`
        await Filesystem.writeFile({
          path: `bsr-calc/Exports/${date}/${fileName}` ,
          data,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
          recursive: true,
        })
        setExportResult({ data, fileName })
        setMessage('File saved to device storage.')
        return
      }

      const blob = new Blob([data], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      try {
        const link = document.createElement('a')
        link.href = url
        link.download = 'schedule.json'
        link.click()
      } finally {
        URL.revokeObjectURL(url)
      }
    } catch {
      window.alert('Export failed.')
    }
  }, [dailyStamina, schedule])

  const shareExport = useCallback(async () => {
    if (!exportResult) return

    const file = new File([exportResult.data], exportResult.fileName, { type: 'application/json' })
    const sharePayload: ShareData = {
      files: [file],
      title: 'Daily Schedule',
      text: 'BSR Daily Schedule export',
    }

    try {
      if (navigator.canShare?.(sharePayload)) {
        await navigator.share(sharePayload)
        return
      }

      if (navigator.share) {
        await navigator.share({
          title: 'Daily Schedule',
          text: exportResult.data,
        })
        return
      }

      setMessage('Sharing is not supported on this device.')
    } catch {
      setMessage('Share cancelled or failed.')
    }
  }, [exportResult])

  const generateManualSchedule = useCallback(() => {
    const item = createScheduleItem(manualSelection.category, selectedFarmLevel, selectedColor, manualSelection.target, 0)
    setSchedule((current) => mergeSchedule(current, [item]))
    setView('schedule')
    setMessage('Target added.')
  }, [manualSelection.category, manualSelection.target, selectedColor, selectedFarmLevel])

  const updateProgress = useCallback((id: string, amount: number, includeStageRewards = false) => {
    let isCompleted = false

    setSchedule((current) => {
      const { didApply, nextSchedule } = applyProgress(current, id, amount, includeStageRewards)
      isCompleted = !didApply
      return nextSchedule
    })

    if (isCompleted) {
      window.alert('This farming item is already complete.')
    }
  }, [])

  const onUpdateCard = useCallback((id: string) => {
    window.alert(`Card ${id} updated!`)
  }, [])

  const editTarget = useCallback((id: string) => {
    const nextTarget = window.prompt('New target?')
    if (nextTarget === null) return
    setSchedule((current) =>
      current.map((item) => (item.id === id ? { ...item, target: normalizeAmount(nextTarget, item.target) } : item)),
    )
  }, [])

  const requestRemove = useCallback((id: string) => {
    const item = schedule.find((entry) => entry.id === id)
    if (item) setPendingRemoval(item)
  }, [schedule])

  const cancelRemove = useCallback(() => {
    setPendingRemoval(null)
  }, [])

  const confirmRemove = useCallback(() => {
    if (!pendingRemoval) return

    setSchedule((current) => current.filter((item) => item.id !== pendingRemoval.id))
    setMessage(`${pendingRemoval.name} removed. Press Save to persist this change.`)
    setPendingRemoval(null)
  }, [pendingRemoval])

  const resetSchedule = useCallback(() => {
    setSchedule([])
    setMessage('Schedule reset. Press Save to persist this reset.')
  }, [])

  const selectPack = useCallback((packId: string) => {
    if (packDefinitions.some((entry) => entry.id === packId)) setSelectedPackId(packId)
  }, [])

  const generatePack = useCallback(() => {
    if (!selectedPack) return

    if (selectedPack.type === 'core' || selectedPack.type === 'set') {
      const stampResult = selectedPack.type === 'core' ? packCoreStampResult : packSetStampResult
      const stampState = selectedPack.type === 'core' ? packCoreStampState : packSetStampState
      const missingKans = Math.max(0, stampResult.kans - packKansOwned)
      const missingEctoplasmGreen = Math.max(0, stampResult.ectoplasmTotal - stampState.ownedEctoplasm)

      const generatedItems = [
        createGreenValueScheduleItem('ectoplasm', characterFarmLevel, missingEctoplasmGreen),
        createKansScheduleItem(characterFarmLevel, missingKans),
      ].filter((item): item is ScheduleItem => item !== null)

      setSchedule((current) => mergeSchedule(current, generatedItems))
      setView('schedule')
      const nexusNote = selectedPack.type === 'set' && stampResult.nexusMissing > 0
        ? ` Nexus Stamp missing ${stampResult.nexusMissing} (unfarmable).`
        : ''
      setMessage(`${selectedPack.name} pack generated.${nexusNote}`)
      return
    }

    const expFarmItems = [
      createExpFarmScheduleItem('book', characterFarmLevel, packCharacterResult.missingExp),
      createExpFarmScheduleItem('tamahagane', characterFarmLevel, packWeaponResult.missingExp),
    ].filter((item): item is ScheduleItem => item !== null)
    const missingKans = Math.max(0, totalKansNeeded - packKansOwned)
    const missingEssenceGreen = Math.max(0, toGreenEquivalent(packCharacterResult.essenceTotal) - toGreenEquivalent(packCharacterState.ownedEssences))
    const missingHammerGreen = Math.max(0, toGreenEquivalent(packWeaponResult.hammerTotal) - toGreenEquivalent(packWeaponState.ownedHammers))
    const missingArtGreen = Math.max(0, toGreenEquivalent(packSkillResult.totals) - toGreenEquivalent(packSkillState.ownedArts))

    const autoConvertItems = [
      createGreenValueScheduleItem('essence', characterFarmLevel, missingEssenceGreen),
      createGreenValueScheduleItem('hammer', characterFarmLevel, missingHammerGreen),
      createGreenValueScheduleItem('art', characterFarmLevel, missingArtGreen),
      createKansScheduleItem(characterFarmLevel, missingKans),
    ].filter((item): item is ScheduleItem => item !== null)

    const generatedItems: ScheduleItem[] = [
      ...expFarmItems,
      ...autoConvertItems,
      ...(packSkillResult.passiveMissingOmamori > 0 ? [createScheduleItem('omamori', characterFarmLevel, 'yellow', packSkillResult.passiveMissingOmamori)] : []),
    ]

    setSchedule((current) => mergeSchedule(current, generatedItems))
    setView('schedule')
    setMessage(`${selectedPack.name} pack generated.`)
  }, [
    characterFarmLevel,
    packCharacterResult.essenceTotal,
    packCharacterResult.missingExp,
    packCharacterState.ownedEssences,
    packCoreStampResult,
    packCoreStampState,
    packKansOwned,
    packSetStampResult,
    packSetStampState,
    packSkillResult.passiveMissingOmamori,
    packSkillResult.totals,
    packSkillState.ownedArts,
    packWeaponResult.hammerTotal,
    packWeaponResult.missingExp,
    packWeaponState.ownedHammers,
    selectedPack,
    totalKansNeeded,
  ])

  const renderView = () => {
    switch (view) {
      case 'entry':
        return (
          <EntryView
            importInput={importInput}
            message={message}
            onImportClick={openImportDialog}
            onLoad={loadFromStorage}
            onSetup={goToSetup}
          />
        )
      case 'setup':
        return (
          <SetupView
            availableColors={availableColors}
            availableLevels={availableLevels}
            characterFarmLevel={characterFarmLevel}
            dailyStamina={dailyStamina}
            isManualAutoConvertCategory={isManualAutoConvertCategory}
            kansOwned={packKansOwned}
            packType={packType}
            selectedPackId={selectedPackId}
            stampCoreState={packCoreStampState}
            stampNexusMissing={stampNexusMissing}
            stampSetState={packSetStampState}
            totalKansNeeded={totalKansNeeded}
            manualSelection={{ ...manualSelection, color: selectedColor, farmLevel: selectedFarmLevel }}
            selectedColor={selectedColor}
            selectedRewardAmount={selectedRewardSummary.amount}
            selectedRewardUnit={selectedRewardSummary.unit}
            selectedStamina={manualSelection.category === 'kans' ? 0 : selectedReward?.stamina ?? 0}
            setupMode={setupMode}
            characterState={packCharacterState}
            skillState={packSkillState}
            weaponState={packWeaponState}
            onBack={goToEntry}
            onCharacterChange={setPackCharacterState}
            onCharacterFarmLevelChange={setCharacterFarmLevel}
            onDailyStaminaChange={setDailyStamina}
            onKansOwnedChange={setPackKansOwned}
            onGenerateCharacterPack={generatePack}
            onGenerateManual={generateManualSchedule}
            onManualSelectionChange={(selection) => setManualSelection((current) => ({ ...current, ...selection }))}
            onSelectPack={selectPack}
            onSetupModeChange={setSetupMode}
            onSkillChange={setPackSkillState}
            onStampCoreChange={setPackCoreStampState}
            onStampSetChange={setPackSetStampState}
            onWeaponChange={setPackWeaponState}
          />
        )
      case 'schedule':
        return (
          <ScheduleView
            exportResult={exportResult}
            importInput={importInput}
            message={message}
            isMobileView={isMobileView}
            dailyStamina={dailyStamina}
            schedule={schedule}
            onCloseExportResult={() => setExportResult(null)}
            onEntry={goToEntry}
            onExport={exportSchedule}
            onImportClick={openImportDialog}
            onLoad={loadFromStorage}
            onRemove={requestRemove}
            onReset={resetSchedule}
            onSave={saveSchedule}
            onSetup={goToSetup}
            onTargetEdit={editTarget}
            onUpdateProgress={updateProgress}
            onUpdateCard={onUpdateCard}
            onShareExport={shareExport}
          />
        )
    }
  }

  return (
    <>
      {renderView()}
      <ConfirmDialog
        open={pendingRemoval !== null}
        title="Remove this farming target?"
        description={pendingRemoval
          ? `"${pendingRemoval.name}" will be removed from the schedule.\n\nIts progress will be deleted and this cannot be undone.`
          : undefined}
        confirmLabel="Remove"
        cancelLabel="Cancel"
        tone="danger"
        onCancel={cancelRemove}
        onConfirm={confirmRemove}
      />
    </>
  )
}
