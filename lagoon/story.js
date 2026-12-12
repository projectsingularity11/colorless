export const crossings=[
 {
  place:'The lagoon',hour:'19.42',title:'The order book',name:'Mina',
  mission:'Carry the wreath to Mina',
  intro:[
    ['Sonia','Tomorrow we scatter Dad’s seeds. I’ve tied every wreath except his.'],
    ['Mina','The shop should have shut two hours ago. Why is the whole order book ticked?'],
    ['Sonia','People asked if they should go elsewhere this week. I said we were managing.'],
    ['Mina','Sonia. There’s no “we” on the rota.'],
    ['Sonia','Take this end of the ribbon. I’ll bring it round the long way.']
  ],
  memories:['His scissors, still in the left drawer.','A pin between his teeth.','“Never cut the ribbon until you know who’s carrying it.”'],
  scene:[
    ['Mina','The wreath’s beautiful. Where did you find white stock in August?'],
    ['Sonia','Three different markets. I had time.'],
    ['Mina','You sent me a photograph at four in the morning. I could see the clock in the glass.'],
    ['Sonia','I kept thinking if I made one he’d have sold, I could go to bed.'],
    ['Mina','I thought you were sending it because you were proud of it. I sent you a heart.']
  ],
  choices:[
    ['Ask her to take the keys.','Mina','I’ll open up. Write down how to get that awful lock to turn.'],
    ['Ask her to stay while you close.','Mina','Yes. Give me five minutes to ring home.']
  ]
 },
 {
  place:'Riva degli Schiavoni',hour:'05.13',title:'The empty seat',name:'Tory',
  mission:'Follow Tory’s blue flowers',
  intro:[
    ['Tory','Did Mina tell you I can’t get the big boat? They want a deposit I haven’t got.'],
    ['Sonia','It’s fine. We’ll stand.'],
    ['Tory','Not all nineteen of us. I can do two trips, if you tell me who goes first.'],
    ['Sonia','He knew nineteen people who’d get up this early?']
  ],
  memories:['A paper bag of warm bread.','Dad waving to the first vaporetto.','Half his breakfast gone to the gulls.'],
  scene:[
    ['Tory','I left his usual seat free. Stupid. That makes eighteen.'],
    ['Sonia','When I rang you from the hospital, do you remember what you said?'],
    ['Tory','I don’t.'],
    ['Sonia','“Thank God you’re the organised one.” I made a list on the back of his discharge form.'],
    ['Tory','I was in the supermarket. I stood in front of the milk until the lights went off.'],
    ['Sonia','I wish you’d told me that instead.']
  ],
  choices:[
    ['I need you to make the calls.','Tory','Give me the list. I’ll tell them it was my idea.'],
    ['I want the first crossing to be ours.','Tory','Just the four of us, then. I’ll ask the others to meet us on the steps.']
  ]
 },
 {
  place:'Piazza San Marco',hour:'05.37',title:'Her good voice',name:'Iris',
  mission:'Find Iris beyond the arcades',
  intro:[
    ['Iris','The printer called about your speech. He wants to know if the last page is missing.'],
    ['Sonia','That’s all of it.'],
    ['Iris','It ends with the opening hours for the shop.'],
    ['Sonia','People keep asking.']
  ],
  memories:['Three mornings before he died.','We argued over the price of roses.','I let him think I was still angry.'],
  scene:[
    ['Iris','You did that voice again. The one you use when somebody changes an order for the third time.'],
    ['Sonia','It gets me to the end of the sentence.'],
    ['Iris','You don’t owe them a speech.'],
    ['Sonia','I want them to know he put the radio in the fridge once. That he was impossible on Sundays. I don’t want to start crying in front of the fishmonger.'],
    ['Iris','He’s already cried in front of me twice.'],
    ['Sonia','Oh. I’d been avoiding him.']
  ],
  choices:[
    ['Will you read it with me?','Iris','Mark where you want me to start. If you go past it I’ll wait.'],
    ['I’ll leave the pages here.','Iris','I’ll keep them in my coat. You can change your mind on the boat.']
  ]
 },
 {
  place:'Bacino di San Marco',hour:'06.04',title:'The water between us',name:'Sonia',
  mission:'Bring the last seeds to the light',
  intro:[
    ['Sonia','The knot’s too tight. I can’t get the wreath open.'],
    ['Mina','Here. Scissors.'],
    ['Sonia','I’d forgotten how heavy they are.']
  ],
  memories:['The first cut.','The ribbon comes away.','All those seeds. Not one of them sinking.'],
  scene:[
    ['Sonia','My father used to ask me to hold the other end. Even when I was too small to reach the table.'],
    ['Sonia','I thought he was teaching me to do it myself.'],
    ['Sonia','Yesterday I had the ribbon between my teeth and both hands full and I was so angry with him for dying.'],
    ['Iris','Do you want me to take over?']
  ],
  choices:[
    ['Please. I want to listen.','Iris','He put the radio in the fridge once. It was still playing when we found it.'],
    ['Give me a second.','Sonia','He put the radio in the fridge once. I can still hear the song.']
  ]
 }
]
export function coda(a){
  return [
    a[1]?'On the first crossing there were four of you and a free seat.':'Tory made eighteen calls. Nobody asked you to explain.',
    a[2]?'The pages came home folded in Iris’s coat.':'Iris kept her finger on the line you’d marked.',
    a[3]?'You had to stop twice. The fishmonger sang the last verse.':'You heard the fishmonger laugh before you could see him.',
    a[0]?'That evening Mina sat on the counter while you turned the sign to CLOSED.':'At nine the lock stuck. Mina lifted the door the way you’d shown her. You were still asleep.'
  ]
}
