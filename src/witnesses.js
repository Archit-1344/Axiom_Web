// The two destinations consume the same physical object. A choice stays reversible
// until the player uses it at the destination.
export const stories=[
  {
    title:'Names in the mist', keeper:'Mei · Keeper of names', kind:'human', x:-8,z:-54,
    place:'Lantern terraces', color:0x73e1da,
    opening:'A wet page slipped out of the temple register. Your name was already on it, Cael. The ink is at least a winter old.',
    question:'The ink will survive one transfer. Who should see the list?',
    paths:[
      {name:'Hang the names',site:'Prayer pavilion',x:-16,z:-70,item:'tea',
        detail:'Copy the roll onto the prayer ribbons so families can find the missing children.',
        result:'The lanterns catch one by one. A father recognises the handwriting beside his daughter’s name. “She was sent away two winters ago.”',
        evidence:'The temple listed Cael before his selection. The families have read the names.',
        aftermath:'For years the families left one lamp burning at home. Tonight they brought them here. Look how many there are.',
        reply:'The families came to my door at dawn. Now we have witnesses the Church cannot quietly erase.'},
      {name:'Save the seal',site:'Jade archive',x:16,z:-70,item:'ore',
        detail:'Press the page into jade wax to preserve the mark of the official who signed it.',
        result:'The seal hardens beneath your palm. A fourth stroke hides behind the dragon’s claw. The same stroke is cut into your orphanage seal.',
        evidence:'A fourth mark links the temple register to Cael’s orphanage seal.',
        aftermath:'An old widow saw the seal and brought me her son’s coat. Four stitches along the cuff. The fourth is violet.',
        reply:'That hidden stroke belonged to a fourth road. It was struck from our maps before you were born.'}
    ]
  },
  {
    title:'The last coal', keeper:'Dara · Kiln tender',kind:'human',x:-9,z:16,
    place:'Cinder works',color:0xff9940,
    opening:'Max dragged this live coal out of a collar press. The Church inspector cut the fuel line before he ran. We have one good burn left.',
    question:'Where will you spend the last coal?',
    paths:[
      {name:'Light the watch',site:'Beacon yard',x:-21,z:11,item:'tonic',
        detail:'Warn the quarry families before the patrol sends them down the north road.',
        result:'The fire leaps the ridge. Three answering lights appear. Max sends word that the children have turned back safely.',
        evidence:'Max diverted the quarry children before the Church patrol reached them.',
        aftermath:'A runner brought this from Max. “All twelve made it up the ridge. Save me half a bun.”',
        reply:'The ridge fires gave Max time to move the children. His message named the patrol that brings the collars.'},
      {name:'Fire the press',site:'Collar foundry',x:22,z:-9,item:'ore',
        detail:'Cast a copy of the inspector’s die and expose who ordered the collars.',
        result:'Molten metal fills the mould. The cooled plate reads “AXIOM · NOVICE FITTING”. Each notch matches a child’s wrist.',
        evidence:'The Church ordered the same collars for novices and imps.',
        aftermath:'I tried the casting against my apprentice’s wrist. It fits. I sent her home before the next shift.',
        reply:'That is the die that made the forest collars. Why does it carry a novice’s measure?'}
    ]
  },
  {
    title:'A light below the tide',keeper:'Sen · Lamplighter',kind:'human',x:-8,z:13,
    place:'Salt gardens',color:0x89bcff,
    opening:'A skiff slipped out of the fog carrying empty shoes. A child’s voice is still calling from the reef. The customs boat is sailing away.',
    question:'The skiff has one signal lens. Where will you mount it?',
    paths:[
      {name:'Guide the skiff',site:'Rescue quay',x:-22,z:-9,item:'tonic',
        detail:'Light the safe passage to bring the stranded travellers ashore.',
        result:'A blue light runs down the pier. A boat slides into the channel. A shivering boy recites the same prayer you learned at breakfast.',
        evidence:'A child from the reef knows the orphanage prayer and remembers sleeping in a cage.',
        aftermath:'The boy is warm now. He said the boatman called this a school trip, right up until the lock clicked.',
        reply:'The boy drew the shrine from memory. He says the Sisters brought him there in his sleep.'},
      {name:'Read the flags',site:'Signal garden',x:15,z:-17,item:'tea',
        detail:'Focus the lens on the customs boat and decode its last message.',
        result:'The pennants spell three words. “RETURN UNBOUND NOVICES.” Beneath them, a dragon flag points inland.',
        evidence:'The customs boat received orders to return unbound novices to Shenlong.',
        aftermath:'I put up the wrong reply on purpose. If customs believes the reef is empty, the next skiff can take its time.',
        reply:'Unbound. The old word for a child whose spirit can still answer a dragon.'}
    ]
  }
];

export function createStory(id,first){
  const story=stories[id];
  const count=first?3:2;
  return {
    ...story,count,choice:null,done:false,tracking:true,
    get path(){return this.paths[this.choice];},
    get goal(){
      if(this.done||!this.tracking)return null;
      if(!this.path)return {x:this.x,z:this.z,task:'Meet '+this.keeper};
      return {...this.path,task:this.path.name+' · '+this.path.site};
    },
    choose(index){
      if(this.done||!this.paths[index])return;
      this.choice=index;
      this.tracking=true;
    },
    resolve(index,p){
      if(this.done||this.choice!==index||!this.path)return false;
      this.done=true;
      this.tracking=false;
      p.add(this.path.item,count);
      p.gain(90);
      return true;
    }
  };
}

export function witnessLines(completed){
  const lines=completed.filter(s=>!s.reported).map(s=>s.path.reply);
  if(completed.length===3 && lines.length)lines.push('Three records of one journey. A name chosen in advance, a collar forged to measure, a boat hired to carry a child. Your ceremony was the last step.');
  return lines;
}
