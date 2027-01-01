/*
 * All icons come from Hugeicons (https://hugeicons.com, free set, MIT licence).
 * To add one: pick it on hugeicons.com, import it here (direct per-icon
 * import · never the package barrel, which pulls ~12k modules into dev
 * compiles) and give it a name below.
 * Which icon belongs to which role, stage or trade: see constants/icon-map.js.
 */
import { HugeiconsIcon } from '@hugeicons/react';
import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon';
import ArrowLeft02Icon from '@hugeicons/core-free-icons/ArrowLeft02Icon';
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon';
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon';
import Bathtub01Icon from '@hugeicons/core-free-icons/Bathtub01Icon';
import BrickWallIcon from '@hugeicons/core-free-icons/BrickWallIcon';
import Building05Icon from '@hugeicons/core-free-icons/Building05Icon';
import BulbIcon from '@hugeicons/core-free-icons/BulbIcon';
import Calculator01Icon from '@hugeicons/core-free-icons/Calculator01Icon';
import Calendar03Icon from '@hugeicons/core-free-icons/Calendar03Icon';
import Comment01Icon from '@hugeicons/core-free-icons/Comment01Icon';
import Cancel01Icon from '@hugeicons/core-free-icons/Cancel01Icon';
import ChartUpIcon from '@hugeicons/core-free-icons/ChartUpIcon';
import CheckListIcon from '@hugeicons/core-free-icons/CheckListIcon';
import CheckmarkBadge01Icon from '@hugeicons/core-free-icons/CheckmarkBadge01Icon';
import ContactBookIcon from '@hugeicons/core-free-icons/ContactBookIcon';
import ContractsIcon from '@hugeicons/core-free-icons/ContractsIcon';
import CrownIcon from '@hugeicons/core-free-icons/CrownIcon';
import CurtainsIcon from '@hugeicons/core-free-icons/CurtainsIcon';
import CustomerService01Icon from '@hugeicons/core-free-icons/CustomerService01Icon';
import DashboardSquare02Icon from '@hugeicons/core-free-icons/DashboardSquare02Icon';
import Delete02Icon from '@hugeicons/core-free-icons/Delete02Icon';
import DeliveryTruck01Icon from '@hugeicons/core-free-icons/DeliveryTruck01Icon';
import DraftingCompassIcon from '@hugeicons/core-free-icons/DraftingCompassIcon';
import File02Icon from '@hugeicons/core-free-icons/File02Icon';
import Flag02Icon from '@hugeicons/core-free-icons/Flag02Icon';
import FolderLibraryIcon from '@hugeicons/core-free-icons/FolderLibraryIcon';
import FridgeIcon from '@hugeicons/core-free-icons/FridgeIcon';
import KitchenUtensilsIcon from '@hugeicons/core-free-icons/KitchenUtensilsIcon';
import Hammer01Icon from '@hugeicons/core-free-icons/Hammer01Icon';
import HardHatIcon from '@hugeicons/core-free-icons/HardHatIcon';
import HelpCircleIcon from '@hugeicons/core-free-icons/HelpCircleIcon';
import Home03Icon from '@hugeicons/core-free-icons/Home03Icon';
import IdentityCardIcon from '@hugeicons/core-free-icons/IdentityCardIcon';
import Image02Icon from '@hugeicons/core-free-icons/Image02Icon';
import InboxIcon from '@hugeicons/core-free-icons/InboxIcon';
import Invoice01Icon from '@hugeicons/core-free-icons/Invoice01Icon';
import Key01Icon from '@hugeicons/core-free-icons/Key01Icon';
import LampCeilingIcon from '@hugeicons/core-free-icons/LampCeilingIcon';
import Layers01Icon from '@hugeicons/core-free-icons/Layers01Icon';
import Link01Icon from '@hugeicons/core-free-icons/Link01Icon';
import LinkSquare02Icon from '@hugeicons/core-free-icons/LinkSquare02Icon';
import Location01Icon from '@hugeicons/core-free-icons/Location01Icon';
import Logout03Icon from '@hugeicons/core-free-icons/Logout03Icon';
import Megaphone01Icon from '@hugeicons/core-free-icons/Megaphone01Icon';
import Menu01Icon from '@hugeicons/core-free-icons/Menu01Icon';
import Message01Icon from '@hugeicons/core-free-icons/Message01Icon';
import Coins01Icon from '@hugeicons/core-free-icons/Coins01Icon';
import Note03Icon from '@hugeicons/core-free-icons/Note03Icon';
import Notification03Icon from '@hugeicons/core-free-icons/Notification03Icon';
import OfficeIcon from '@hugeicons/core-free-icons/OfficeIcon';
import PackageIcon from '@hugeicons/core-free-icons/PackageIcon';
import PaintBoardIcon from '@hugeicons/core-free-icons/PaintBoardIcon';
import PaintBrush02Icon from '@hugeicons/core-free-icons/PaintBrush02Icon';
import PencilEdit02Icon from '@hugeicons/core-free-icons/PencilEdit02Icon';
import PlayCircleIcon from '@hugeicons/core-free-icons/PlayCircleIcon';
import PrinterIcon from '@hugeicons/core-free-icons/PrinterIcon';
import Plug01Icon from '@hugeicons/core-free-icons/Plug01Icon';
import PlusSignIcon from '@hugeicons/core-free-icons/PlusSignIcon';
import RepairIcon from '@hugeicons/core-free-icons/RepairIcon';
import Search01Icon from '@hugeicons/core-free-icons/Search01Icon';
import Sent02Icon from '@hugeicons/core-free-icons/Sent02Icon';
import Sofa01Icon from '@hugeicons/core-free-icons/Sofa01Icon';
import SquareLock02Icon from '@hugeicons/core-free-icons/SquareLock02Icon';
import StarIcon from '@hugeicons/core-free-icons/StarIcon';
import Store01Icon from '@hugeicons/core-free-icons/Store01Icon';
import TaskDone01Icon from '@hugeicons/core-free-icons/TaskDone01Icon';
import ThreeDViewIcon from '@hugeicons/core-free-icons/ThreeDViewIcon';
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon';
import UserAdd01Icon from '@hugeicons/core-free-icons/UserAdd01Icon';
import UserGroupIcon from '@hugeicons/core-free-icons/UserGroupIcon';
import Wallet01Icon from '@hugeicons/core-free-icons/Wallet01Icon';

const ICONS = {
  // Modules, roles and stages
  'layout': DashboardSquare02Icon,
  'projects': Building05Icon,
  'proposal': ContractsIcon,
  'design': DraftingCompassIcon,
  'calculator': Calculator01Icon,
  'truck': DeliveryTruck01Icon,
  'hard-hat': HardHatIcon,
  'key': Key01Icon,
  'wrench': RepairIcon,
  'wallet': Wallet01Icon,
  'client': ContactBookIcon,
  'store': Store01Icon,
  'users': UserGroupIcon,
  'chat': Message01Icon,
  'send': Sent02Icon,
  'folder': FolderLibraryIcon,
  'crown': CrownIcon,
  'clipboard-check': TaskDone01Icon,
  'megaphone': Megaphone01Icon,
  'palette': PaintBoardIcon,
  'cube': ThreeDViewIcon,
  'id-card': IdentityCardIcon,
  'headset': CustomerService01Icon,
  'user-plus': UserAdd01Icon,
  'badge-check': CheckmarkBadge01Icon,
  // Trades and materials
  'brick': BrickWallIcon,
  'plug': Plug01Icon,
  'shower': Bathtub01Icon,
  'hammer': Hammer01Icon,
  'ceiling': LampCeilingIcon,
  'armchair': Sofa01Icon,
  'kitchen': KitchenUtensilsIcon,
  'light': BulbIcon,
  'paint': PaintBrush02Icon,
  'decor': CurtainsIcon,
  'fridge': FridgeIcon,
  'floor': Layers01Icon,
  'package': PackageIcon,
  // Record types
  'house': Home03Icon,
  'office': OfficeIcon,
  'advance': Coins01Icon,
  'milestone': Flag02Icon,
  'banknote': Invoice01Icon,
  'file-text': File02Icon,
  'link': Link01Icon,
  'note': Note03Icon,
  'image': Image02Icon,
  'star': StarIcon,
  // Interface
  'search': Search01Icon,
  'plus': PlusSignIcon,
  'x': Cancel01Icon,
  'chevron-down': ArrowDown01Icon,
  'chevron-right': ArrowRight01Icon,
  'arrow-left': ArrowLeft02Icon,
  'arrow-right': ArrowRight02Icon,
  'menu': Menu01Icon,
  'log-out': Logout03Icon,
  'pencil': PencilEdit02Icon,
  'trash': Delete02Icon,
  'check': Tick02Icon,
  'inbox': InboxIcon,
  'lock': SquareLock02Icon,
  'external-link': LinkSquare02Icon,
  'help': HelpCircleIcon,
  'play': PlayCircleIcon,
  'trending-up': ChartUpIcon,
  'map-pin': Location01Icon,
  'calendar': Calendar03Icon,
  'tasks': CheckListIcon,
  'bell': Notification03Icon,
  'printer': PrinterIcon,
  'download': ArrowDown01Icon,
  'comment': Comment01Icon,
};

export default function Icon({ name, size = 18, className = '', strokeWidth = 1.5, ...rest }) {
  const icon = ICONS[name];
  if (!icon) return null;
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      color="currentColor"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...rest}
    />
  );
}
