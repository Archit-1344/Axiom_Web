# AXIOM · The three seals

Start the game with Enter. Follow the nave to the first chandelier, turn right into the dining hall and speak to Max. Find Sister at the church doors, then return to the altar. Select a seal and confirm your destination. Talk to Max once more to depart. Complete any remaining Willowmere errands before you leave.

## Your first posting

Max joins Emberwatch. Cael can choose any of the three villages. The first visit to each settlement begins with a fitting at its forge. Look for a smoking chimney, crossed blades and a gold marker. Step inside and press E near the smith. Another dwarf works the anvil.

| Village | Smith | Equipment | Leads |
| --- | --- | --- | --- |
| Shenlong Peak | Bo Ren | Cloudsteel jian | Cross the bridge, visit the forge to the right and meet the guide in the market. The main chapter continues here. |
| Emberwatch | Torra | Cinder greatsword | Meet Max in the square and Bran to the northwest. Investigate the bell and the cart behind the north gate. |
| Tideglass | Nori | Tide sabre | Cross the canal for Ari and Osa. Look for a manifest at the east jetty and a hymn stone past the north gate. |

Before leaving Willowmere, inspect the dye vat beside the eastern lane for a clue about the three seals.

Open K and choose Roads to travel outside combat after your fitting. You can visit every village. The first seal grants one extra supply when you complete its local story. Progress lasts for this session. Reloading starts a fresh game.

## The three investigations

After the forge, follow the diamond to a local contact. Press E to hear their story and choose a plan. You can return to change it until you act at a site. Either route awards 90 XP and supplies. Visit the contact afterwards to hear what happened.

| Village | Contact | Decision |
| --- | --- | --- |
| Shenlong Peak | Mei | Share the register with families at the prayer pavilion or preserve its seal at the Jade archive. |
| Emberwatch | Dara | Warn the quarry families at the beacon yard or copy the collar die at the foundry. |
| Tideglass | Sen | Guide a rescue boat from the quay or read the customs signals from the garden. |

Take evidence to Ryujin in the Chief’s Hall after training. He accepts later discoveries on return visits. The three stories are optional and come together at the summit.

## Field controls

| Input | Action |
| --- | --- |
| Arrow keys, Shift | Move, walk slowly |
| W / S, A / D | Tilt the camera up / down, orbit left / right |
| Right mouse drag | Turn the camera |
| E | Speak, inspect or advance dialogue |
| M, T | Valley map and three-hour wait during the opening |
| G | Switch between the local investigation and other objectives after a fitting |
| J | Journal and collected evidence |
| K, I, Escape | Character menu, inventory, close a panel |
| F, Q, Space | Sword attack, hold guard, dodge forward |
| 1, 2, 3, 4 | Heavy Strike, Triple Slash, Whirlwind Slash, Dragon’s Fury |
| R, V, 5, 6 | Spirit Bolt, Spiritual Awareness, Spirit Shield, Spirit Dash |

Unlock techniques in Skills. Follow a connected line from a learned technique to its next tier. Counter Attack modifies F for a short window after a successful block. The dojo still teaches Spirit Bolt and refunds the skill point if you learned it earlier.

You start with two skill points. Each level grants three attribute points and two skill points. Open Character to allocate attributes. The blue spirit pool pays for spells. The gold resonance gauge fills through focused attacks and activates Dragon Blessing. Chain attacks build corruption.

Defeated imps drop star iron. Return to a smith with three pieces to temper the equipped blade. A return visit also restores your resources and refreshes Last Stand. Quest rewards include armour that you can swap in the pack.

## Local preview

Run `npm.cmd run dev -- --host 127.0.0.1 --port 5175` from the project directory. The development URL `/?view=selection` starts at the altar when you press Enter. Use `/?view=ember` or `/?view=tide` and press P to check either new village directly. These preview shortcuts are excluded from production.

Run `node --test tests/world.test.js tests/progression.test.js` for the automated checks and `npm.cmd run build` for a production build.
