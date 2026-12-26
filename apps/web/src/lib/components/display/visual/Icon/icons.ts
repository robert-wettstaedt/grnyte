import type { IconName } from '@grnyte/shared/theme/icons'
import type { IconProps } from '@lucide/svelte'
// Deep paths: the barrel loads every icon, about 6 s per cold test worker.
import ArrowLeft from '@lucide/svelte/icons/arrow-left'
import ArrowRight from '@lucide/svelte/icons/arrow-right'
import ArrowUpDown from '@lucide/svelte/icons/arrow-up-down'
import AtSign from '@lucide/svelte/icons/at-sign'
import Award from '@lucide/svelte/icons/award'
import Bell from '@lucide/svelte/icons/bell'
import Bold from '@lucide/svelte/icons/bold'
import Bookmark from '@lucide/svelte/icons/bookmark'
import Calendar from '@lucide/svelte/icons/calendar'
import Car from '@lucide/svelte/icons/car'
import Check from '@lucide/svelte/icons/check'
import ChevronDown from '@lucide/svelte/icons/chevron-down'
import ChevronLeft from '@lucide/svelte/icons/chevron-left'
import ChevronRight from '@lucide/svelte/icons/chevron-right'
import ChevronUp from '@lucide/svelte/icons/chevron-up'
import CircleAlert from '@lucide/svelte/icons/circle-alert'
import CircleDashed from '@lucide/svelte/icons/circle-dashed'
import CircleUser from '@lucide/svelte/icons/circle-user'
import Clock from '@lucide/svelte/icons/clock'
import Cloud from '@lucide/svelte/icons/cloud'
import CloudOff from '@lucide/svelte/icons/cloud-off'
import Code from '@lucide/svelte/icons/code'
import Compass from '@lucide/svelte/icons/compass'
import Copy from '@lucide/svelte/icons/copy'
import Crown from '@lucide/svelte/icons/crown'
import Ellipsis from '@lucide/svelte/icons/ellipsis'
import ExternalLink from '@lucide/svelte/icons/external-link'
import Eye from '@lucide/svelte/icons/eye'
import EyeOff from '@lucide/svelte/icons/eye-off'
import FileText from '@lucide/svelte/icons/file-text'
import Flag from '@lucide/svelte/icons/flag'
import FolderInput from '@lucide/svelte/icons/folder-input'
import Gauge from '@lucide/svelte/icons/gauge'
import GripHorizontal from '@lucide/svelte/icons/grip-horizontal'
import GripVertical from '@lucide/svelte/icons/grip-vertical'
import Heart from '@lucide/svelte/icons/heart'
import History from '@lucide/svelte/icons/history'
import Hourglass from '@lucide/svelte/icons/hourglass'
import Image from '@lucide/svelte/icons/image'
import ImageOff from '@lucide/svelte/icons/image-off'
import Info from '@lucide/svelte/icons/info'
import Italic from '@lucide/svelte/icons/italic'
import KeyRound from '@lucide/svelte/icons/key-round'
import Layers from '@lucide/svelte/icons/layers'
import Lightbulb from '@lucide/svelte/icons/lightbulb'
import Link from '@lucide/svelte/icons/link'
import Link2Off from '@lucide/svelte/icons/link-2-off'
import List from '@lucide/svelte/icons/list'
import ListFilter from '@lucide/svelte/icons/list-filter'
import LocateFixed from '@lucide/svelte/icons/locate-fixed'
import Lock from '@lucide/svelte/icons/lock'
import LogOut from '@lucide/svelte/icons/log-out'
import Mail from '@lucide/svelte/icons/mail'
import Map from '@lucide/svelte/icons/map'
import MapPin from '@lucide/svelte/icons/map-pin'
import MapPinSearch from '@lucide/svelte/icons/map-pin-search'
import MapPinX from '@lucide/svelte/icons/map-pin-x'
import Maximize2 from '@lucide/svelte/icons/maximize-2'
import Merge from '@lucide/svelte/icons/merge'
import MessageCircle from '@lucide/svelte/icons/message-circle'
import Minimize2 from '@lucide/svelte/icons/minimize-2'
import Minus from '@lucide/svelte/icons/minus'
import MonitorSmartphone from '@lucide/svelte/icons/monitor-smartphone'
import Mountain from '@lucide/svelte/icons/mountain'
import Navigation from '@lucide/svelte/icons/navigation'
import Newspaper from '@lucide/svelte/icons/newspaper'
import Pause from '@lucide/svelte/icons/pause'
import PawPrint from '@lucide/svelte/icons/paw-print'
import Pickaxe from '@lucide/svelte/icons/pickaxe'
import Play from '@lucide/svelte/icons/play'
import Plus from '@lucide/svelte/icons/plus'
import Redo2 from '@lucide/svelte/icons/redo-2'
import RefreshCw from '@lucide/svelte/icons/refresh-cw'
import RotateCcw from '@lucide/svelte/icons/rotate-ccw'
import Route from '@lucide/svelte/icons/route'
import Search from '@lucide/svelte/icons/search'
import Send from '@lucide/svelte/icons/send'
import Settings from '@lucide/svelte/icons/settings'
import Share from '@lucide/svelte/icons/share'
import Smartphone from '@lucide/svelte/icons/smartphone'
import Smile from '@lucide/svelte/icons/smile'
import SmilePlus from '@lucide/svelte/icons/smile-plus'
import SquareParking from '@lucide/svelte/icons/square-parking'
import SquarePen from '@lucide/svelte/icons/square-pen'
import Star from '@lucide/svelte/icons/star'
import StepBack from '@lucide/svelte/icons/step-back'
import StepForward from '@lucide/svelte/icons/step-forward'
import Stone from '@lucide/svelte/icons/stone'
import TentTree from '@lucide/svelte/icons/tent-tree'
import Trash2 from '@lucide/svelte/icons/trash-2'
import TrendingUp from '@lucide/svelte/icons/trending-up'
import TriangleAlert from '@lucide/svelte/icons/triangle-alert'
import Undo2 from '@lucide/svelte/icons/undo-2'
import User from '@lucide/svelte/icons/user'
import UserCheck from '@lucide/svelte/icons/user-check'
import Users from '@lucide/svelte/icons/users'
import UsersRound from '@lucide/svelte/icons/users-round'
import Utensils from '@lucide/svelte/icons/utensils'
import Volleyball from '@lucide/svelte/icons/volleyball'
import Volume1 from '@lucide/svelte/icons/volume-1'
import VolumeX from '@lucide/svelte/icons/volume-x'
import WifiOff from '@lucide/svelte/icons/wifi-off'
import X from '@lucide/svelte/icons/x'
import Zap from '@lucide/svelte/icons/zap'
import type { Component } from 'svelte'

/** Each name of the shared list as its Lucide component. The list names the Lucide icon, and a test holds both together. */
export const icons = {
  'alert-triangle': TriangleAlert,
  area: Mountain,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up-down': ArrowUpDown,
  'at-sign': AtSign,
  award: Award,
  ball: Volleyball,
  bell: Bell,
  block: Stone,
  bold: Bold,
  bolt: Zap,
  bookmark: Bookmark,
  calendar: Calendar,
  car: Car,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'circle-alert': CircleAlert,
  'circle-dashed': CircleDashed,
  clock: Clock,
  close: X,
  cloud: Cloud,
  'cloud-off': CloudOff,
  code: Code,
  copy: Copy,
  crown: Crown,
  edit: SquarePen,
  explore: Compass,
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  feed: Newspaper,
  'file-text': FileText,
  filter: ListFilter,
  flag: Flag,
  'folder-input': FolderInput,
  food: Utensils,
  gauge: Gauge,
  'grip-horizontal': GripHorizontal,
  'grip-vertical': GripVertical,
  heart: Heart,
  history: History,
  hourglass: Hourglass,
  image: Image,
  'image-off': ImageOff,
  info: Info,
  italic: Italic,
  key: KeyRound,
  layers: Layers,
  lightbulb: Lightbulb,
  link: Link,
  list: List,
  locate: LocateFixed,
  lock: Lock,
  'log-out': LogOut,
  mail: Mail,
  map: Map,
  'map-pin': MapPin,
  'map-pin-search': MapPinSearch,
  'map-pin-x': MapPinX,
  maximize: Maximize2,
  merge: Merge,
  messageCircle: MessageCircle,
  minimize: Minimize2,
  minus: Minus,
  'monitor-smartphone': MonitorSmartphone,
  more: Ellipsis,
  mountain: Mountain,
  navigation: Navigation,
  'no-signal': WifiOff,
  parking: SquareParking,
  pause: Pause,
  paw: PawPrint,
  pickaxe: Pickaxe,
  play: Play,
  plus: Plus,
  profile: CircleUser,
  redo: Redo2,
  'rotate-ccw': RotateCcw,
  route: Route,
  search: Search,
  send: Send,
  settings: Settings,
  share: Share,
  smartphone: Smartphone,
  smile: Smile,
  smilePlus: SmilePlus,
  star: Star,
  'step-back': StepBack,
  'step-forward': StepForward,
  sync: RefreshCw,
  'tent-tree': TentTree,
  trash: Trash2,
  'trending-up': TrendingUp,
  undo: Undo2,
  unlink: Link2Off,
  user: User,
  'user-check': UserCheck,
  users: Users,
  'users-round': UsersRound,
  'volume-1': Volume1,
  'volume-off': VolumeX,
} satisfies Record<IconName, Component<IconProps>>

export type { IconName }
