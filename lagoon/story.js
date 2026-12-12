export const crossings=[
 {
  place:'Grand Canal',hour:'19.42',title:'The order book',name:'Mina',
  mission:'Bring Mina the shop orders',
  intro:[
    ['Sonia','Tomorrow we scatter Dad’s seeds. I’ve tied every wreath except his.'],
    ['Mina','The shop should have shut two hours ago. Why is the whole order book ticked?'],
    ['Sonia','People asked if they should go elsewhere this week. I said we were managing.'],
    ['Mina','Sonia. You’re the only one on the rota. Bring me the order slips. I can take the morning shift.'],
    ['Sonia','I’ll follow the brass rings down the canal. Give me a minute to find the slips.']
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
  place:'Ponte di Rialto',hour:'05.13',title:'The empty seat',name:'Tory',
  mission:'Reach Tory beyond the bridge',
  intro:[
    ['Tory','Did Mina tell you I can’t get the big boat? They want a deposit I haven’t got.'],
    ['Sonia','It’s fine. We’ll stand.'],
    ['Tory','Not all nineteen of us. I can do two trips, if you tell me who goes first.'],
    ['Sonia','Nineteen people. I’ll meet you on the other side of the bridge with the passenger list.']
  ],
  memories:['A paper bag of warm bread.','Dad waving to the first vaporetto.','Half his breakfast gone to the gulls.'],
  scene:[
    ['Tory','I left his usual seat free on the second trip. I put his name down, then had to rub it out.'],
    ['Sonia','When I rang you from the hospital, do you remember what you said?'],
    ['Tory','I don’t.'],
    ['Sonia','“Thank God you’re the organised one.” I made a list on the back of his discharge form.'],
    ['Tory','I was in the supermarket. I stood in front of the milk until the lights went off.'],
    ['Sonia','I wish you’d told me that instead.']
  ],
  choices:[
    ['I need you to make the calls.','Tory','Give me the list. I’ll tell them it was my idea.'],
    ['Can we sit together at the back?','Tory','I’ll ask the cousins to sit up front. I’ll bring the bread.']
  ]
 },
 {
  place:'San Polo',hour:'05.37',title:'Her good voice',name:'Iris',
  mission:'Bring the speech to Iris',
  intro:[
    ['Iris','The printer called about your speech. He wants to know if the last page is missing.'],
    ['Sonia','That’s all of it.'],
    ['Iris','It ends with the opening hours for the shop.'],
    ['Sonia','People keep asking. I’ll bring the pages to San Polo. Could we go through them together?']
  ],
  memories:['Three mornings before we lost him.','We argued over the price of roses.','I let him think I was still angry.'],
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
  place:'Rialto at sunrise',hour:'06.04',title:'The water between us',name:'Sonia',
  mission:'Return to the Rialto with the wreath',
  intro:[
    ['Sonia','The knot’s too tight. I can’t get the wreath open.'],
    ['Mina','Here. Scissors.'],
    ['Sonia','I’d forgotten how heavy they are. Meet me at the Rialto. I want to open it there.']
  ],
  memories:['The first cut.','The ribbon comes away.','All those seeds. Not one of them sinking.'],
  scene:[
    ['Sonia','My father used to ask me to hold the other end. Even when I was too small to reach the table.'],
    ['Sonia','I thought he was teaching me to do it myself.'],
    ['Sonia','Yesterday I had the ribbon between my teeth and both hands full and I was so angry he wasn’t there to help.'],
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
    a[1]?'The four of you sat at the back and shared a loaf of warm bread.':'Tory made eighteen calls. Nobody asked you to explain.',
    a[2]?'The pages came home folded in Iris’s coat.':'Iris kept her finger on the line you’d marked.',
    a[3]?'You had to stop twice. The fishmonger sang the last verse.':'You heard the fishmonger laugh before you could see him.',
    a[0]?'That evening Mina sat on the counter while you turned the sign to CLOSED.':'At nine the lock stuck. Mina lifted the door the way you’d shown her. You were still asleep.'
  ]
}

// Each delivery supplies the information for the next job.
export const jobs=[
 {
  name:'Share the morning shift',
  note:'Mina opens the shop at seven. The baker collects roses at eight. The ferry takes the lilies at nine. Put the slips in the order Mina needs them.',
  pieces:['Lilies for the ferry','Shop keys','Roses for the bakery'],order:[1,2,0],
  hint:'The door has to be open before the first collection.',
  finish:'Both orders are ready. The keys are on the counter between you and Mina.'
 },
 {
  name:'Plan two crossings',
  note:'Ten seats on the first boat. Keep families together. The four of us have to arrive first, and the choir of five must stay for rehearsal. Who fills all ten seats?',
  pieces:['The choir · 5','Sonia and friends · 4','The cousins · 6','The neighbors · 4'],order:[1,2],any:true,
  hint:'Save the choir for later. Start with the four friends and count the seats left.',
  finish:'Ten on the first boat, nine on the second. Tory takes the list.'
 },
 {
  name:'Make room in the speech',
  note:'Iris suggests two lines for the family gathering. Keep a memory that sounds like Dad and one honest feeling. Leave the shop announcements for the front door.',
  pieces:['“He sang while he worked.”','“Orders resume on Monday.”','“I miss hearing him downstairs.”','“We deliver across the canal.”'],order:[0,2],any:true,
  hint:'What will the family remember about him? How does Sonia feel about it?',
  finish:'Iris folds the shop notices into her pocket. There are just two lines left.'
 },
 {
  name:'Untie the wreath',
  note:'Mina holds the loose end. Follow the thread back through Dad’s knot, starting with the outside loop. Study the order, then undo it in reverse.',
  pieces:['The small knot','The inside twist','The long loop','The ribbon tail'],order:[3,2,1,0],
  hint:'Work from the free end back toward the knot. You can look at the pattern again.',
  finish:'The ribbon loosens. Sonia can feel someone holding the other end.'
 }
]
export function check(job,picks){
 const correct=picks.every((n,i)=>job.any?job.order.includes(n):job.order[i]===n)
 if(new Set(picks).size!==picks.length||!correct)return 'retry'
 return picks.length===job.order.length?'done':'more'
}
