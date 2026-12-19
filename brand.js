// The editable studio file. Use plain text (no HTML). Keep URLs relative for offline media.
window.STUDIO = {
  name: 'Aftermath Studios', title:'AFTERMATH', suffix:'STUDIOS', established:2022,
  logo: 'assets/studio.png', monogram:'assets/mark.svg',
  colors:{ivory:'#FFF1BC',ink:'#050c17',paper:'#fff8e4'},
  line:'Creative Production & Digital Experiences',
  statement:'We turn ideas into experiences that stay.',
  website:'https://www.aftermathstudios.in', email:'aftermathstudios.connect@gmail.com',
  socials:{
    Instagram:'https://www.instagram.com/aftermath.studios/',
    LinkedIn:'https://www.linkedin.com/company/aftermathstudios/'
  },
  // HTTPS form processor accepting JSON. Leave blank for the included local Node endpoint.
  // Opening index.html as a file uses a prefilled email draft instead.
  endpoint:'',
  seo:{title:'Aftermath Studios — Creative Production & Digital Experiences',
    description:'An independent studio in Nagpur, India. Explore our films, post-production, motion design, visual identities and interactive websites.',image:'assets/night.jpg'},
  nav:[
    ['work','Selected Projects / 2026'],['motion','Movement & Animation'],['film','Editing & Post-Production'],
    ['design','Visual Communication'],['digital','Websites & Experiences'],
    ['services','What We Do'],['about','Inside Aftermath'],['contact','Start a Conversation']
  ],
  about:{
    title:'We create what stays.',
    paragraphs:[
      'Aftermath Studios is an independent creative production and post-production studio in Nagpur, India.',
      'We bring editors, designers and creative producers to the same table. Together with brands, agencies and creators, we shape the first idea, find the rhythm of the edit and carry it through to the final frame.',
      'Some projects begin with a single shot. Others take us from a campaign film to a visual identity and an interactive website. What ties them together is how we want the audience to feel.'
    ],
    approach:['Creative thinking','Visual storytelling','Technical precision','Collaborative execution','Attention to detail']
  },
  services:[
    ['Video production & post-production','We shape raw footage into brand films, commercials, corporate stories, event aftermovies and social cuts. Our editors take each film through picture lock, colour and sound.','film'],
    ['Motion graphics & animation','We animate type, build 2D sequences and combine illustration with visual effects for explainers, brand identities and title sequences.','motion'],
    ['Graphic design','A visual idea can travel from a poster to a campaign. We design identities, key art, campaign graphics and social assets.','design'],
    ['Digital experiences','We design and develop responsive websites and interactive worlds, bringing art direction, animation and code into one process.','digital']
  ],
  contact:{title:'Have something in mind?',subtitle:'Let’s make something worth remembering.',types:['Film & post-production','Motion graphics','Graphic design','Website & digital','Creative direction','Other']},
  categories:['Brand Films','Motion Graphics','Social Media Campaigns','Commercial Videos','Graphic Design','Digital Experiences'],
  // Self-initiated work made for this site. Only entries explicitly approved below are shown.
  // Client examples (Shell, ManpowerGroup, NTT DATA, EAG) stay offline until artwork is cleared.
  projects:[
    {approved:true,id:'crossing',title:'The Crossing',client:'Aftermath Studios',year:2026,category:'Brand Films',
     filter:['film','motion'],image:'assets/night.jpg',video:'assets/work/crossing.mp4',
     description:'A solitary traveler follows a line of lanterns through a moonlit valley.',
     details:'A seven-second opening film for the studio. A single descending shot moves from the scale of the mountains to the small pool of light inside the canoe. The silent cut was captured from our real-time river scene.',
     services:['Art direction','3D animation','Camera choreography','Editing']},
    {approved:true,id:'first-light',title:'First Light',client:'Aftermath Studios',year:2026,category:'Digital Experiences',
     filter:['digital'],image:'assets/work/dawn.jpg',video:'',
     description:'The same stretch of water, seen in nine different combinations of weather and light.',
     details:'The river is a navigable environment. Steer between the banks and watch the reflections break around the paddle. Changes in light travel across the sky, fog and water together.',
     services:['Interaction design','Three.js development','Procedural audio'],experience:true},
    {approved:true,id:'nightfall',title:'Nightfall',client:'Aftermath Studios',year:2026,category:'Motion Graphics',
     filter:['motion','design'],image:'assets/work/titles.jpg',video:'assets/work/titles.mp4',
     description:'An opening title that takes its cue from the movement of water.',
     details:'An in-house typography study for the river experience. The letterforms rise through individual masks before the smaller credits settle into place.',
     services:['Title design','Kinetic typography','Motion direction']},
    {approved:true,id:'afterglow',title:'Afterglow',client:'Aftermath Studios',year:2026,category:'Graphic Design',
     filter:['design'],image:'assets/work/sunset.jpg',video:'',
     description:'A colour study for the studio’s river sequence, set at the last light of day.',
     details:'The amber of the small lantern becomes the palette for the whole valley. We paired a warm sky with slate water to keep the figure legible in silhouette.',
     services:['Visual development','Colour direction','Key art']}
  ]
};
