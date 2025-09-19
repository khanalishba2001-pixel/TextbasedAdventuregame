
class Room {
  constructor(name, description) {
    this.name = name;
    this.description = description;
    this.exits = {};
    this.items = [];
    this.characters = [];
  }
  connect(direction, room) {
    this.exits[direction] = room;
  }
}

class Item {
  constructor(name, description, onUse = null) {
    this.name = name;
    this.description = description;
    this.onUse = onUse;
  }
}

class Character {
  constructor(name, hp, attack, friendly = false, dialogue = null) {
    this.name = name;
    this.hp = hp;
    this.attack = attack;
    this.friendly = friendly;
    this.dialogue = dialogue;
  }
}

class Player {
  constructor() {
    this.name = "Adventurer";
    this.hp = 10;
    this.attack = 2;
    this.inventory = [];
    this.currentRoom = null;
  }
  isAlive() {
    return this.hp > 0;
  }
}

class Game {
  constructor() {
    this.rooms = {};
    this.player = new Player();
    this.logElement = document.getElementById("log");
    this.roomNameEl = document.getElementById("room-name");
    this.roomDescEl = document.getElementById("room-desc");
    this.hpEl = document.getElementById("hp");
    this.atkEl = document.getElementById("atk");
    this.inventoryEl = document.getElementById("inventory");
    this.init();
  }

  init() {
    // Rooms
    const start = new Room("Entrance Hall", "You stand in a dimly lit hall. Paths lead north and east.");
    const north = new Room("Treasure Room", "A glittering room with a golden idol on a pedestal.");
    const east = new Room("Dark Corridor", "A long corridor with a suspicious pit in the middle.");
    const altar = new Room("Altar Chamber", "An ancient altar stands here. Perhaps you can place something on it.");

    start.connect("north", north);
    start.connect("east", east);
    north.connect("south", start);
    east.connect("west", start);
    east.connect("east", altar);
    altar.connect("west", east);

    // Items
    const sword = new Item("sword", "A sharp sword. Increases attack.", (game) => {
      game.player.attack += 2;
      game.log("You feel stronger! Attack increased.");
    });
    start.items.push(sword);

    const idol = new Item("golden idol", "A shining golden idol. Looks valuable.");
    north.items.push(idol);

    const rope = new Item("rope", "A sturdy rope. Needed to cross the pit safely.");
    // Place rope in Treasure Room
    north.items.push(rope);

    // Characters
    const goblin = new Character("goblin", 5, 2, false);
    east.characters.push(goblin);

    this.rooms = { start, north, east, altar };
    this.player.currentRoom = start;
    this.updateUI();
    this.log("Welcome to the adventure! Type 'help' for commands.");
  }

  log(message) {
    this.logElement.innerHTML += `<div>> ${message}</div>`;
    this.logElement.scrollTop = this.logElement.scrollHeight;
  }

  updateUI() {
    const room = this.player.currentRoom;
    this.roomNameEl.textContent = room.name;
    this.roomDescEl.textContent = room.description;
    this.hpEl.textContent = this.player.hp;
    this.atkEl.textContent = this.player.attack;
    this.inventoryEl.textContent = this.player.inventory.map(i => i.name).join(", ") || "(empty)";
  }

  move(direction) {
    const current = this.player.currentRoom;
    const next = current.exits[direction];
    if (!next) {
      this.log("You can't go that way.");
      return;
    }
    // Pit logic: need rope to cross east from Dark Corridor
    if (current.name === "Dark Corridor" && direction === "east" && !this.player.inventory.some(i => i.name === "rope")) {
      this.log("You try to cross the pit but fall! You lose.");
      this.player.hp = 0;
      this.checkGameOver();
      return;
    }
    this.player.currentRoom = next;
    this.describeRoom();
    this.updateUI();
  }

  describeRoom() {
    const room = this.player.currentRoom;
    this.log(`You are in ${room.name}. ${room.description}`);
    if (room.items.length > 0) this.log("You see: " + room.items.map(i => i.name).join(", "));
    if (room.characters.length > 0) this.log("You encounter: " + room.characters.map(c => c.name).join(", "));
  }

  take(itemName) {
    const room = this.player.currentRoom;
    const index = room.items.findIndex(i => i.name === itemName);
    if (index >= 0) {
      const item = room.items.splice(index, 1)[0];
      this.player.inventory.push(item);
      this.log(`You picked up ${item.name}.`);
    } else {
      this.log(`No ${itemName} here.`);
    }
    this.updateUI();
  }

  use(itemName) {
    const item = this.player.inventory.find(i => i.name === itemName);
    if (!item) {
      this.log(`You don't have ${itemName}.`);
      return;
    }
    if (item.onUse) {
      item.onUse(this);
      this.player.inventory = this.player.inventory.filter(i => i !== item);
    } else if (itemName === "golden idol" && this.player.currentRoom.name === "Altar Chamber") {
      this.log("You place the idol on the altar. You win!");
    } else {
      this.log("Nothing happens.");
    }
    this.updateUI();
  }

  attack(targetName) {
    const room = this.player.currentRoom;
    const enemy = room.characters.find(c => c.name === targetName);
    if (!enemy) {
      this.log(`No ${targetName} here.`);
      return;
    }
    enemy.hp -= this.player.attack;
    this.log(`You hit the ${enemy.name}. Its HP is now ${enemy.hp}.`);
    if (enemy.hp <= 0) {
      this.log(`You defeated the ${enemy.name}!`);
      room.characters = room.characters.filter(c => c !== enemy);
    } else {
      this.player.hp -= enemy.attack;
      this.log(`The ${enemy.name} hits you back! Your HP: ${this.player.hp}`);
      this.checkGameOver();
    }
    this.updateUI();
  }

  checkGameOver() {
    if (!this.player.isAlive()) {
      this.log("You have perished. Game over.");
    }
  }

  handleCommand(cmd) {
    const [action, ...rest] = cmd.toLowerCase().split(" ");
    const arg = rest.join(" ");
    switch (action) {
      case "go": this.move(arg); break;
      case "take": this.take(arg); break;
      case "use": this.use(arg); break;
      case "attack": this.attack(arg); break;
      case "look": this.describeRoom(); break;
      case "help": this.log("Commands: go <dir>, take <item>, use <item>, attack <enemy>, look, inventory"); break;
      case "inventory": this.log("Inventory: " + (this.player.inventory.map(i => i.name).join(", ") || "(empty)")); break;
      default: this.log("Unknown command.");
    }
  }
}

// ======================= INIT =======================
const game = new Game();
game.describeRoom();

document.getElementById("enter").addEventListener("click", () => {
  const cmd = document.getElementById("cmd").value;
  document.getElementById("cmd").value = "";
  game.handleCommand(cmd);
});

document.querySelectorAll("[data-dir]").forEach(btn => {
  btn.addEventListener("click", () => game.move(btn.dataset.dir));
});

document.getElementById("look").addEventListener("click", () => game.describeRoom());
document.getElementById("inv").addEventListener("click", () => game.handleCommand("inventory"));
document.getElementById("restart").addEventListener("click", () => location.reload());

document.getElementById("export").addEventListener("click", () => {
  const blob = new Blob([game.logElement.innerText], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "game-log.txt";
  a.click();
});

document.getElementById("clear-log").addEventListener("click", () => {
  game.logElement.innerHTML = "";
});