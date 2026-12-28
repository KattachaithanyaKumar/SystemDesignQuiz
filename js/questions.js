// level: 1 Easy, 2 Medium, 3 Hard. ref: reference relationships using singular entity names.
const Q = [
  {
    level: 1, title: "Library",
    prompt: "A member borrows a copy of a book written by an author.",
    details: [
      "Books and authors have a many-to-many relationship — a book can have several authors, and an author can write several books.",
      "Each copy is of one book, and a book can have many copies.",
      "A loan records one copy borrowed by one member; copies and members can appear in many loans."
    ],
    ref: "book<>author;copy>book;loan>copy;loan>member"
  },
  {
    level: 1, title: "Blog",
    prompt: "A user writes a post and comments on a post; a post has tags.",
    details: [
      "Each post is written by one user, and a user can write many posts.",
      "Each comment belongs to one post and is written by one user.",
      "Posts and tags are many-to-many — a post can have several tags, and a tag can label several posts."
    ],
    ref: "post>user;comment>post;comment>user;post<>tag"
  },
  {
    level: 1, title: "To-do app",
    prompt: "A user keeps a list of tasks and labels each task.",
    details: [
      "Each list belongs to one user, and a user can keep many lists.",
      "Each task belongs to one list.",
      "Tasks and labels are many-to-many — a task can have several labels, and a label can be used on several tasks."
    ],
    ref: "list>user;task>list;task<>label"
  },
  {
    level: 1, title: "School",
    prompt: "A student enrols in a course taught by a teacher.",
    details: [
      "Each course is taught by one teacher, and a teacher can teach many courses.",
      "Students and courses are many-to-many — a student can enrol in several courses, and a course can have several students."
    ],
    ref: "course>teacher;student<>course"
  },
  {
    level: 1, title: "Clinic",
    prompt: "A patient books an appointment with a doctor, who writes a prescription.",
    details: [
      "Each appointment is for one patient and with one doctor; patients and doctors can have many appointments.",
      "Each prescription belongs to exactly one appointment (one-to-one)."
    ],
    ref: "appointment>patient;appointment>doctor;prescription-appointment"
  },
  {
    level: 1, title: "Movie database",
    prompt: "A movie has actors and genres, and a user writes a review.",
    details: [
      "Movies and actors are many-to-many, and movies and genres are many-to-many.",
      "Each review is for one movie and written by one user."
    ],
    ref: "movie<>actor;movie<>genre;review>movie;review>user"
  },
  {
    level: 1, title: "Recipe book",
    prompt: "A user publishes a recipe made from ingredients, in steps.",
    details: [
      "Each recipe is published by one user.",
      "Recipes and ingredients are many-to-many.",
      "Each step belongs to one recipe, and a recipe can have many steps."
    ],
    ref: "recipe>user;recipe<>ingredient;step>recipe"
  },
  {
    level: 1, title: "Gym",
    prompt: "A member buys a plan and books a class run by a trainer.",
    details: [
      "Each member buys one plan, and a plan can be bought by many members.",
      "Each class is run by one trainer.",
      "Members and classes are many-to-many — a member can book several classes."
    ],
    ref: "member>plan;class>trainer;member<>class"
  },
  {
    level: 2, title: "WhatsApp",
    prompt: "A user joins a one-to-one or group chat, sends a message with an attachment, and gets a read receipt.",
    details: [
      "Users and chats are many-to-many — a chat can have several users, and a user can join several chats.",
      "Each message belongs to one chat and is sent by one user.",
      "Each attachment belongs to one message.",
      "Each read receipt is for one message and one user."
    ],
    ref: "user<>chat;message>chat;message>user;attachment>message;receipt>message;receipt>user"
  },
  {
    level: 2, title: "Instagram",
    prompt: "A user publishes a post with media, receives likes and comments, and follows another user.",
    details: [
      "Each post is published by one user, and a post can have many media items.",
      "A like connects one user to one post; a user can like many posts.",
      "Each comment belongs to one post and is written by one user.",
      "Users follow other users — a many-to-many relationship from users to users."
    ],
    ref: "post>user;media>post;like>post;like>user;comment>post;comment>user;user<>user"
  },
  {
    level: 2, title: "E-commerce store",
    prompt: "A user places an order for products in a category, pays for the order, and reviews a product.",
    details: [
      "Each product belongs to one category.",
      "Each order is placed by one user; orders and products are many-to-many (an order can contain several products).",
      "Each payment is for one order.",
      "Each review is for one product and written by one user."
    ],
    ref: "product>category;order>user;order<>product;payment>order;review>product;review>user"
  },
  {
    level: 2, title: "Food delivery",
    prompt: "A user orders menu items from a restaurant, and a rider delivers the order.",
    details: [
      "Each menu item belongs to one restaurant.",
      "Each order is placed by one user, from one restaurant, and delivered by one rider.",
      "Orders and menu items are many-to-many — an order can contain several items."
    ],
    ref: "menu_item>restaurant;order>user;order>restaurant;order>rider;order<>menu_item"
  },
  {
    level: 2, title: "Ticket booking",
    prompt: "A user books a seat for a movie show on a screen in a theatre, and pays for the booking.",
    details: [
      "Each screen belongs to one theatre, and each seat belongs to one screen.",
      "Each show is for one movie and on one screen; a movie can have many shows.",
      "Each booking is made by one user for one show; bookings and seats are many-to-many.",
      "Each payment is for one booking (one-to-one)."
    ],
    ref: "screen>theatre;seat>screen;show>movie;show>screen;booking>user;booking>show;booking<>seat;payment-booking"
  },
  {
    level: 2, title: "Slack",
    prompt: "A user joins a workspace and channel, posts threaded messages, and reacts to a message.",
    details: [
      "Users and workspaces are many-to-many; each channel belongs to one workspace.",
      "Users and channels are many-to-many.",
      "Each message belongs to one channel and is written by one user; a message can reply to a parent message (self-reference).",
      "Each reaction is for one message and one user."
    ],
    ref: "user<>workspace;channel>workspace;user<>channel;message>channel;message>user;message>message;reaction>message;reaction>user"
  },
  {
    level: 2, title: "Spotify",
    prompt: "An artist releases an album of tracks; a user follows an artist and builds a playlist of tracks.",
    details: [
      "Each album is by one artist, and each track belongs to one album.",
      "Each playlist is owned by one user.",
      "Playlists and tracks are many-to-many.",
      "Users and artists are many-to-many (users follow artists)."
    ],
    ref: "album>artist;track>album;playlist>user;playlist<>track;user<>artist"
  },
  {
    level: 2, title: "Hotel booking",
    prompt: "A user reserves a room in a hotel, pays for the reservation, and reviews the hotel.",
    details: [
      "Each room belongs to one hotel.",
      "Each reservation is made by one user for one room.",
      "Each payment is for one reservation.",
      "Each review is written by one user for one hotel."
    ],
    ref: "room>hotel;reservation>user;reservation>room;payment>reservation;review>hotel;review>user"
  },
  {
    level: 2, title: "Project tracker",
    prompt: "A user joins a project, works on issues in sprints, and comments on an issue.",
    details: [
      "Users and projects are many-to-many.",
      "Each sprint belongs to one project.",
      "Each issue belongs to one project, may belong to one sprint, and is assigned to one user.",
      "Each comment belongs to one issue and is written by one user."
    ],
    ref: "user<>project;sprint>project;issue>project;issue>sprint;issue>user;comment>issue;comment>user"
  },
  {
    level: 2, title: "Online banking",
    prompt: "A customer has an account at a branch, with cards and transactions.",
    details: [
      "Each account belongs to one customer and is held at one branch.",
      "Each card belongs to one account.",
      "Each transaction belongs to one account."
    ],
    ref: "account>customer;account>branch;card>account;transaction>account"
  },
  {
    level: 3, title: "YouTube",
    prompt: "A user creates a channel, uploads videos, subscribes to a channel, comments on a video, replies to a comment, and keeps a playlist of videos.",
    details: [
      "Each channel belongs to one user; users and channels are also many-to-many (subscriptions).",
      "Each video belongs to one channel.",
      "Each comment is on one video by one user; comments can reply to a parent comment (self-reference).",
      "Each playlist belongs to one user; playlists and videos are many-to-many."
    ],
    ref: "channel>user;video>channel;user<>channel;comment>video;comment>user;comment>comment;playlist>user;playlist<>video"
  },
  {
    level: 3, title: "Uber",
    prompt: "A rider books a trip with a driver in a vehicle, pays for the trip, and leaves a rating.",
    details: [
      "Each vehicle belongs to one driver.",
      "Each trip is booked by one rider, driven by one driver, and uses one vehicle.",
      "Each payment is for one trip (one-to-one).",
      "Each rating is for one trip."
    ],
    ref: "vehicle>driver;trip>rider;trip>driver;trip>vehicle;payment-trip;rating>trip"
  },
  {
    level: 3, title: "Airline",
    prompt: "A user makes a booking with a ticket for a passenger on a flight between airports, with a seat on an aircraft.",
    details: [
      "Each flight is between two airports (origin and destination) and uses one aircraft.",
      "Each seat is on one aircraft.",
      "Each booking is made by one user and can include many tickets.",
      "Each ticket is for one flight, one passenger, and one seat."
    ],
    ref: "flight>airport;flight>aircraft;seat>aircraft;booking>user;ticket>booking;ticket>flight;ticket>passenger;ticket>seat"
  },
  {
    level: 3, title: "Learning platform",
    prompt: "An instructor teaches a course with modules, lessons, and quizzes; a student enrols, tracks progress, and earns a certificate.",
    details: [
      "Each course is taught by one instructor, and each module belongs to one course.",
      "Each lesson and each quiz belongs to one module.",
      "Students and courses are many-to-many (enrolment).",
      "Progress records one student's completion of one lesson.",
      "Each certificate is for one student and one course."
    ],
    ref: "course>instructor;module>course;lesson>module;quiz>module;student<>course;progress>student;progress>lesson;certificate>student;certificate>course"
  },
  {
    level: 3, title: "Warehouse",
    prompt: "A warehouse keeps inventory of products, orders from a supplier, and receives shipments.",
    details: [
      "Inventory links one product to one warehouse, and a warehouse can stock many products.",
      "Each purchase order is from one supplier and for one warehouse; purchase orders and products are many-to-many.",
      "Each shipment is for one purchase order."
    ],
    ref: "inventory>product;inventory>warehouse;purchase_order>supplier;purchase_order>warehouse;purchase_order<>product;shipment>purchase_order"
  },
  {
    level: 3, title: "Access control",
    prompt: "An organisation has users, roles, and permissions; a user has a role, and an audit log records activity.",
    details: [
      "Each user and each role belongs to one organisation.",
      "Users and roles are many-to-many.",
      "Roles and permissions are many-to-many.",
      "Each audit log belongs to one user."
    ],
    ref: "user>organisation;role>organisation;user<>role;role<>permission;audit_log>user"
  },
  {
    level: 3, title: "Subscription billing",
    prompt: "A customer subscribes to a plan, gets an invoice with items, and pays with a payment method.",
    details: [
      "Each subscription belongs to one customer and is for one plan.",
      "Each invoice is for one subscription, and an invoice has many invoice items.",
      "Each payment is for one invoice.",
      "Each payment method belongs to one customer."
    ],
    ref: "subscription>customer;subscription>plan;invoice>subscription;invoice_item>invoice;payment>invoice;payment_method>customer"
  },
  {
    level: 3, title: "Hospital",
    prompt: "A department has doctors and wards with beds; an admission of a patient under a doctor gets a bill.",
    details: [
      "Each doctor and each ward belongs to one department.",
      "Each bed belongs to one ward.",
      "Each admission is for one patient, assigned to one bed and one doctor.",
      "Each bill is for one admission (one-to-one)."
    ],
    ref: "doctor>department;ward>department;bed>ward;admission>patient;admission>bed;admission>doctor;bill-admission"
  },
  {
    level: 3, title: "Stock trading",
    prompt: "A user has an account, places an order for a stock, which becomes a trade and a holding.",
    details: [
      "Each account belongs to one user.",
      "Each order belongs to one account and is for one stock.",
      "Each trade is created from one order.",
      "Each holding belongs to one account and is for one stock."
    ],
    ref: "account>user;order>account;order>stock;trade>order;holding>account;holding>stock"
  },
  {
    level: 3, title: "Survey builder",
    prompt: "A user builds a form with questions and options; a response has answers.",
    details: [
      "Each form is created by one user, and each question belongs to one form.",
      "Each option belongs to one question.",
      "Each response is for one form; each answer belongs to one response and one question.",
      "Answers and options are many-to-many (the options selected by an answer)."
    ],
    ref: "form>user;question>form;option>question;response>form;answer>response;answer>question;answer<>option"
  }
];
