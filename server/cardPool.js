class CardPool {
  constructor() {
    this.cards = this.generateCards();
  }

  generateCards() {
    const cards = [];
    
    const redCards = [
      { id: 'red_sg', name: '汤普森', position: 'shooting_guard', positionName: '得分后卫', rarity: 'red', rarityName: '红色', points: 3 },
      { id: 'red_pg', name: '库里', position: 'point_guard', positionName: '控球后卫', rarity: 'red', rarityName: '红色', points: 3 },
      { id: 'red_pf', name: '字母哥', position: 'power_forward', positionName: '大前锋', rarity: 'red', rarityName: '红色', points: 3 },
      { id: 'red_sf', name: '詹姆斯', position: 'small_forward', positionName: '小前锋', rarity: 'red', rarityName: '红色', points: 3 },
      { id: 'red_c', name: '约基奇', position: 'center', positionName: '中锋', rarity: 'red', rarityName: '红色', points: 3 }
    ];

    const goldCards = [
      { id: 'gold_sg', name: '爱德华兹', position: 'shooting_guard', positionName: '得分后卫', rarity: 'gold', rarityName: '金色', points: 2 },
      { id: 'gold_pg', name: '亚历山大', position: 'point_guard', positionName: '控球后卫', rarity: 'gold', rarityName: '金色', points: 2 },
      { id: 'gold_pf', name: '浓眉', position: 'power_forward', positionName: '大前锋', rarity: 'gold', rarityName: '金色', points: 2 },
      { id: 'gold_sf', name: '杜兰特', position: 'small_forward', positionName: '小前锋', rarity: 'gold', rarityName: '金色', points: 2 },
      { id: 'gold_c', name: '恩比德', position: 'center', positionName: '中锋', rarity: 'gold', rarityName: '金色', points: 2 }
    ];

    const greenCards = [
      { id: 'green_sg', name: '布克', position: 'shooting_guard', positionName: '得分后卫', rarity: 'green', rarityName: '绿色', points: 1 },
      { id: 'green_pg', name: '东契奇', position: 'point_guard', positionName: '控球后卫', rarity: 'green', rarityName: '绿色', points: 1 },
      { id: 'green_pf', name: '班凯罗', position: 'power_forward', positionName: '大前锋', rarity: 'green', rarityName: '绿色', points: 1 },
      { id: 'green_sf', name: '莱昂纳德', position: 'small_forward', positionName: '小前锋', rarity: 'green', rarityName: '绿色', points: 1 },
      { id: 'green_c', name: '文班亚马', position: 'center', positionName: '中锋', rarity: 'green', rarityName: '绿色', points: 1 }
    ];

    cards.push(...redCards);
    cards.push(...goldCards);
    cards.push(...greenCards);

    return cards;
  }

  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  drawCards(count) {
    return this.cards.splice(0, count);
  }

  getCounterMap() {
    return {
      'point_guard': 'center',
      'shooting_guard': 'small_forward',
      'power_forward': 'small_forward',
      'small_forward': 'point_guard',
      'center': 'power_forward'
    };
  }

  getPositionName(position) {
    const names = {
      'point_guard': '控球后卫',
      'shooting_guard': '得分后卫',
      'power_forward': '大前锋',
      'small_forward': '小前锋',
      'center': '中锋'
    };
    return names[position] || position;
  }
}

module.exports = CardPool;
