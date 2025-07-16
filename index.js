const express = require('express')
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const app = express()
const port = process.env.PORT || 3000;
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

//middleware
app.use(cors({
  origin: [
    'https://matrimony-server-side-nu.vercel.app',
    'https://tiedforlife-d52c8.web.app',
    'https://tiedforlife-d52c8.firebaseapp.com',
    'http://localhost:5173'
    
    
  ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  credentials: true
}));
app.use(express.json());




const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.7xrscoe.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {

    const userCollection = client.db('tied_life').collection('users');
    const bioCollection = client.db('tied_life').collection('bioData');
    const reviewCollection = client.db('tied_life').collection('reviews');
    const paymentCollection = client.db('tied_life').collection('payments');
    const favoriteCollection = client.db('tied_life').collection('favorite');
    const premiumCollection = client.db('tied_life').collection('premium');



    //jwt related api's
    app.post('/jwt', async (req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: '5h' });
      res.send({ token });
    })

    //middlewares
    const verifyToken = (req, res, next) => {
      console.log("inside verify token", req.headers.authorization);
      if (!req.headers.authorization) {
        return res.status(401).send({ message: 'Unauthorized access' })
      }
      const token = req.headers.authorization.split(' ')[1];
      jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
        if (err) {
          return res.status(401).send({ message: ' UnAuthorized access' })
        }
        req.decoded = decoded;
        next();
      })
    }




    //use verify admin after verify token
    const verifyAdmin = async (req, res, next) => {
      const email = req.decoded.email;
      const query = { email: email };
      const user = await userCollection.findOne(query);
      const isAdmin = user?.role === 'admin';
      if (!isAdmin) {
        return res.status(403).send({ message: 'Forbidden access' })
      }
      next();
    }


    //user related api
    app.get('/users', verifyToken, verifyAdmin, async (req, res) => {
      const result = await userCollection.find().toArray();
      console.log(result);
      res.send(result);
    })

    app.get('/users/admin/:email', verifyToken, async (req, res) => {
      const email = req.params.email;

      // if(email !== req.decoded.email){
      //   return res.status(403).send({ message: 'Forbidden access' })
      // }
      const query = { email: email };
      const user = await userCollection.findOne(query);
      let admin = false;
      if (user) {
        admin = user?.role === 'admin'
      }
      res.send({ admin });
    })


    // app.post('/users', async (req, res) => {
    //   const user = req.body;
    //   console.log("Received User:", user);
    //   const query = { email: user.email }
    //   const existingUser = await userCollection.findOne(query);

    //   if (existingUser) {
    //     return res.send({ message: 'user already exists', insertedId: null });
    //   }
    //   const result = await userCollection.insertOne(user);
    //   console.log("Inserted User:", result);
    //   res.send(result);
    // })


    // FIX: Add this POST route to save a new user to your database
    app.post('/users', async (req, res) => {
      try {
        const user = req.body;

        // A check to prevent adding the same user twice
        const query = { email: user.email };
        const existingUser = await userCollection.findOne(query);
        if (existingUser) {
          return res.send({ message: 'User already exists', insertedId: null });
        }

        // Insert the new user
        const result = await userCollection.insertOne(user);
        res.send(result);

      } catch (error) {
        console.error("Error saving user:", error);
        res.status(500).send({ message: "Failed to save user to database" });
      }
    });


    app.patch('/users/admin/:id', verifyToken, verifyAdmin, async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const updatedDoc = {
        $set: {
          role: 'admin'
        }
      }
      const result = await userCollection.updateOne(filter, updatedDoc)
      res.send(result);
    })


    app.patch('/users/premium/:id', verifyToken, verifyAdmin, async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const updatedDoc = {
        $set: {
          status: 'premium'
        }
      }
      const result = await userCollection.updateOne(filter, updatedDoc)
      res.send(result);
    })


    // GET a user's premium status by email
    // app.get('/users/premium/:email', async (req, res) => {
    //   const email = req.params.email;
    //   const query = { email: email };
    //   const user = await userCollection.findOne(query);
    //   let premium = false;
    //   if (user) {
    //     premium = user?.premium === true;
    //   }
    //   res.send({ premium });
    // });


    app.delete('/users/:id', verifyToken, verifyAdmin, async (req, res) => {
      const id = req.params.id;
      console.log("Deleting user with ID:", id);
      const query = { _id: new ObjectId(id) }
      const result = await userCollection.deleteOne(query);
      res.send(result);
    })






    //reviews related apis
    app.get('/successReview', async (req, res) => {
      const result = await reviewCollection.find().toArray();
      res.send(result);
    })

    // app.post('/successReview', async(req,res)=>{
    //   const story = req.body;
    //   const result = await reviewCollection.insertOne(story);
    //   res.send(result);
    // })


    app.post('/successReview', async (req, res) => {
      try {
        const storyData = req.body;

        // You can add validation here if needed

        const result = await reviewCollection.insertOne(storyData);
        res.send(result);

      } catch (error) {
        console.error("Error saving success story:", error);
        res.status(500).send({ message: "Failed to save success story" });
      }
    });







    //review details 
    app.get('/successReview/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) }
      const result = await reviewCollection.findOne(query);
      res.send(result);
    })



    //bioData related api's
    app.get('/bioData', async (req, res) => {
      console.log('Fetching bioData...');

      const email = req.query.email;
      const { minAge, maxAge, gender, permanentDivision } = req.query;

      let query = {};

      if (email) {
        query.email = email
      }

      // Filter Object
      // let query = {};
      if (minAge && maxAge) {
        query.age = { $gte: parseInt(minAge), $lte: parseInt(maxAge) };
      }

      if (gender) query.gender = gender;
      if (permanentDivision) query.permanentDivision = permanentDivision;
      console.log("Query:", query);

      // console.log("Received minAge:", minAge);
      // console.log("Received maxAge:", maxAge);
      // console.log("Received biodataType:", biodataType);
      // console.log("Received permanentDivision:", permanentDivision);
      // console.log("Final Query:", query);

      const result = await bioCollection.find(query).toArray();
      res.send(result);
    });


    // app.get('/bioData/:id', async (req, res) => {
    //   const id = req.params.id;
    //   const query = { _id: new ObjectId(id) }
    //   const result = await bioCollection.findOne(query);
    //   res.send(result);
    // })



    
    // almost final code
  //   app.get('/bioData/:id', verifyToken, async (req, res) => {
  //     const id = req.params.id;
  //     const query = { _id: new ObjectId(id) }
  //     const result = await bioCollection.findOne(query);

  //     if (!result) {
  //       return res.status(404).send({ message: 'Biodata not found' });
  //     }

  //     // Check if logged-in user is premium
  //     const userEmail = req.decoded.email;
  //     const user = await userCollection.findOne({ email: userEmail });

  //     if (!user) {
  //       return res.status(404).send({ message: 'User not found' });
  //     }

  //     // If user is not premium, remove contact info
  //     // if (user.status !== 'premium') {
  //     //   delete result.contactEmail;
  //     //   delete result.mobileNumber;
  //     // }

  //     if (user.status !== 'premium') {
  //   const payment = await paymentCollection.findOne({
  //     email: userEmail,
  //     bioDataId: result.id // note: your biodata "id" (like 29), not _id
  //   });

  //   if (!payment) {
  //     // Not paid: remove contact info
  //     delete result.contactEmail;
  //     delete result.mobileNumber;
  //   }
  // }
      
  //     res.send(result);
  //   })



// a's code
  app.get('/bioData/:id', verifyToken, async (req, res) => {
  const id = req.params.id;
  const userEmail = req.decoded.email;

  // Find the biodata by ID
  const biodata = await bioCollection.findOne({ _id: new ObjectId(id) });
  if (!biodata) {
    return res.status(404).send({ message: 'Biodata not found' });
  }

  // Find the user
  const user = await userCollection.findOne({ email: userEmail });
  if (!user) {
    return res.status(404).send({ message: 'User not found' });
  }

  //  Final Logic
  // Admin can see all contact info
  if (user.role === 'admin' || user.status === 'premium') {
    return res.send(biodata);
  }

  // If user is owner of biodata, show contact info always
  if (biodata.email === userEmail) {
    return res.send(biodata);
  }
  
  
  // Check payment - if paid for this biodata
  const payment = await paymentCollection.findOne({
    email: userEmail,
    bioDataId: biodata.biodataId, // Use parseInt if stored as number
    status: 'Approved',
  });

  console.log("Payment found?", payment);

  if (payment) {
    // Attach payment info for frontend display
    biodata.paymentInfo = payment;
    return res.send(biodata);
  }

  // Otherwise hide contact info
  delete biodata.contactEmail;
  delete biodata.mobileNumber;

  res.send(biodata);
});




    // app.get('/bioDataCount', async(req,res)=>{
    //   const count = await bioCollection.estimatedDocumentCount();;
    //   res.send({count});
    // })

    app.get('/bioDataCount', async (req, res) => {
      try {
        // Corrected to use the variable you defined: bioCollection
        const count = await bioCollection.estimatedDocumentCount();
        res.send({ count: count });
      } catch (error) {
        console.error("Failed to get bioDataCount:", error);
        res.status(500).send({ message: "Internal server error" });
      }
    });


    //create or update bioData
    // app.post('/bioData', async (req, res) => {
    //   try {
    //     const biodata = req.body;
    //     const userEmail = biodata.email;

    //     // Check if the biodata already exists
    //     const existingBiodata = await bioCollection.findOne({ email: userEmail });

    //     if (!existingBiodata) {
    //       // Find the last inserted biodata ID only if inserting a new record
    //       const lastBiodata = await bioCollection.find().sort({ biodataId: -1 }).limit(1).toArray();
    //       const newId = lastBiodata.length > 0 ? lastBiodata[0].biodataId + 1 : 1;

    //       // Assign new ID
    //       biodata.biodataId = newId;

    //       // Insert the new biodata
    //       const result = await bioCollection.insertOne(biodata);
    //       return res.send({ message: 'Biodata created successfully', result });
    //     }

    //     // If biodata exists, update it
    //     const result = await bioCollection.updateOne(
    //       { email: userEmail },
    //       { $set: biodata }
    //     );

    //     res.send({ message: 'Biodata updated successfully', result });

    //   } catch (error) {
    //     console.error(error);
    //     res.status(500).send({ message: 'Error creating/updating biodata' });
    //   }
    // });



   app.post('/bioData', async (req, res) => {
  try {
    const biodata = req.body;
    const userEmail = biodata.email;

    if (!userEmail) {
      return res.status(400).send({ message: 'Email is required.' });
    }

    // Check if biodata already exists
    const existingBiodata = await bioCollection.findOne({ email: userEmail });

    if (!existingBiodata) {
      // Create new biodata
      const lastBiodata = await bioCollection.find()
        .sort({ id: -1 })  // Use 'id'
        .limit(1)
        .toArray();

      const newId = lastBiodata.length > 0 ? lastBiodata[0].id + 1 : 1;

      biodata.id = newId; // Set 'id'

      const result = await bioCollection.insertOne(biodata);

      return res.send({
        message: 'Biodata created successfully',
        id: newId,
        result,
      });
    }

    // Update existing biodata (keep the same 'id')
    const result = await bioCollection.updateOne(
      { email: userEmail },
      { $set: biodata }
    );

    return res.send({
      message: 'Biodata updated successfully',
      id: existingBiodata.id,
      result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error creating/updating biodata' });
  }
});




    // Get last biodata ID
    app.get('/bioData/lastId', async (req, res) => {
      try {
        const lastBiodata = await bioCollection.find().sort({ biodataId: -1 }).limit(1).toArray();
        const lastId = lastBiodata.length > 0 ? lastBiodata[0].biodataId : 0;
        res.send({ lastId });
      } catch (error) {
        console.error("Error fetching last biodata ID:", error);
        res.status(500).send({ message: "Server error" });
      }
    });



    //favorite api's
    app.post('/favorite', async (req, res) => {
      const person = req.body;
      const result = await favoriteCollection.insertOne(person);
      res.send(result);
    })

    // app.get('/favorite', verifyToken, async (req, res) => {
    //   const email = req.query.email;
    //   const query = { email: email };
    //   console.log(query)
    //   const result = await favoriteCollection.find(query).toArray();
    //   res.send(result);
    // })

    // FIX: Add this GET route to fetch favorite biodatas for a user
    app.get('/favorite', verifyToken, async (req, res) => {
      try {
        const email = req.query.email;
        if (!email) {
          return res.status(400).send({ message: 'Email query parameter is required.' });
        }

        const query = { email: email };
        const result = await favoriteCollection.find(query).toArray();
        res.send(result);

      } catch (error) {
        console.error("Error fetching favorites:", error);
        res.status(500).send({ message: "Failed to fetch favorites" });
      }
    });





    // DELETE favorite item by ID
    app.delete('/favorite/:id', verifyToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await favoriteCollection.deleteOne(query);
      res.setHeader("Cache-Control", "no-cache");
      res.send(result);
    });




    //payment intent
    // app.post('/create-payment-intent', async (req,res)=>{
    //   const {amount} = req.body;

    //   // Minimum amount check (5 dollars = 500 cents)
    //   if (isNaN(amount) || amount < 500) {
    //     return res.status(400).send({ message: 'Invalid amount' });
    // }

    //   try{
    //     const paymentIntent = await stripe.paymentIntents.create({
    //       amount: amount,
    //       currency: 'usd',
    //       payment_method_types: ['card']
    //     });
    //     res.send({
    //       clientSecret: paymentIntent.client_secret
    //     })
    //   }
    //   catch (error) {
    //     console.error('Error creating payment intent:', error);
    //     res.status(500).send({ error: 'Error creating payment intent' });
    // }
    // })


    app.post('/create-payment-intent', async (req, res) => {
      // FIX 1: Expect 'price' from the frontend
      const { price } = req.body;

      // FIX 2: Convert the price (in dollars) to the smallest unit (cents)
      const amount = parseInt(price * 100);

      // Now, validate the amount in cents
      if (isNaN(amount) || amount < 50) { // Stripe's minimum is $0.50 (50 cents)
        return res.status(400).send({ message: 'Invalid amount. Minimum is $0.50' });
      }

      try {
        const paymentIntent = await stripe.paymentIntents.create({
          amount: amount, // Use the calculated amount in cents
          currency: 'usd',
          payment_method_types: ['card']
        });
        res.send({
          clientSecret: paymentIntent.client_secret
        });
      } catch (error) {
        console.error('Error creating payment intent:', error);
        res.status(500).send({ error: 'Error creating payment intent' });
      }
    });



// payments new add
//     app.get('/payments', async (req, res) => {
//   try {
//     const { email, bioDataId } = req.query;

//     // Safety checks
//     if (!email || !bioDataId) {
//       return res.status(400).send({ error: 'Missing email or bioDataId' });
//     }

//     // Construct the query
//     const query = {
//       email: email,
//       bioDataId: parseInt(bioDataId), // assuming biodataId is stored as number
//     };

//     const payments = await paymentCollection.find(query).toArray();

//     res.send(payments);
//   } catch (error) {
//     console.error('Error fetching payments:', error);
//     res.status(500).send({ error: 'Internal server error' });
//   }
// });



// a's code

app.get('/payments', async (req, res) => {
  try {
    const { email, biodataId } = req.query;

    if (!email || !biodataId) {
      return res.status(400).json({ error: 'Missing email or biodataId' });
    }

    const payments = await paymentCollection
      .find({ email: email, biodataId: biodataId })
      .toArray();

    res.json(payments);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});








    app.get('/payments/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await paymentCollection.findOne(query);

      if (!result) {
        return res.status(404).send({ message: 'Payment not found' });
      }

      res.send(result);
    });


    app.get('/payments/:email', verifyToken, async (req, res) => {
      const query = { email: req.params.email }
      if (req.params.email !== req.decoded.email) {
        return res.status(403).send({ message: 'forbidden access' })
      }
      const result = await paymentCollection.find(query).toArray();
      res.send(result);
    });


    // app.post('/payments', async (req, res) => {
    //   const payment = req.body;
    //   const paymentResult = await paymentCollection.insertOne(payment);
    //   console.log('payment info', payment);
    //   res.send(paymentResult);

    // })


    // POST /payments - Saves a payment record after a successful transaction
    // app.post('/payments', verifyToken, async (req, res) => {
    //   const payment = req.body; // Should contain { transactionId, email, biodataId, amount, date }

    //   // Security check: ensure the email in the payment record matches the logged-in user
    //   if (req.decoded.email !== payment.email) {
    //     return res.status(403).send({ message: 'Forbidden: User mismatch.' });
    //   }

    //   // Save the payment details to your 'payments' collection
    //   const result = await paymentCollection.insertOne(payment);
    //   res.send(result);
    // });


    // almost final for payment
//     app.post('/payments', verifyToken, async (req, res) => {
//     try {
//         const payment = req.body;

//         if (req.decoded.email !== payment.email) {
//             return res.status(403).send({ message: 'Forbidden access' });
//         }

//         const requestedBio = await bioCollection.findOne({ biodataId: payment.bioDataId });

//         if (!requestedBio) {
//             return res.status(404).send({ message: "The requested user's profile was not found." });
//         }

//         // --- THIS IS THE FIX ---
//         // Use the correct field names from the database log you provided
//         payment.mobileNumber = requestedBio.mobileNumber;
//         payment.contactEmail = requestedBio.contactEmail;
//         // --- END OF FIX ---

//         payment.status = 'pending';

//         const result = await paymentCollection.insertOne(payment);
//         res.send(result);

//     } catch (error) {
//         console.error("Error processing payment:", error);
//         res.status(500).send({ message: "Server error while processing payment." });
//     }
// });


//  a's code
app.post('/payments', async (req, res) => {
  const payment = req.body;

  const {
    name,
    email,
    mobileNumber,
    transitionId,
    amount,
    date,
    biodataId,
    status
  } = payment;

  // ✅ Validate required fields
  if (!email || !transitionId || !amount || !biodataId) {
    return res.status(400).send({ message: "Missing required payment fields" });
  }

  try {
    const paymentDoc = {
      name: name || "N/A",
      email,
      mobileNumber: mobileNumber || "N/A",
      transitionId,
      amount,
      date: date || new Date(),
      biodataId,
      status: status || "pending"
    };

    const result = await paymentCollection.insertOne(paymentDoc);
    res.send(result);

  } catch (error) {
    console.error("Error saving payment:", error);
    res.status(500).send({ message: "Failed to save payment" });
  }
});





    app.get("/contact/:email", async (req, res) => {
      const email = req.params.email;
      console.log(email);

      try {
        const result = await paymentCollection.find({ email: email }).toArray();

        if (result.length === 0) {
          return res.status(404).json({ message: "No contact requests found!" });
        }

        console.log(result);
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
      }
    });




    app.delete("/contact/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const result = await paymentCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Contact request not found!" });
        }
        res.json({ message: "Contact request deleted successfully!" });
      } catch (error) {
        console.error("Error deleting contact request:", error);
        res.status(500).json({ message: "Server error", error });
      }
    });




    app.get('/admin/payments', async (req, res) => {
      try {
        const payments = await paymentCollection.find().toArray(); // Get all payments
        res.status(200).json(payments); // Send all payment data to the admin
      } catch (error) {
        console.error("Error fetching payments:", error);
        res.status(500).json({ message: "Server error" });
      }
    });


    app.get('/payments/:email', verifyToken, async (req, res) => {
      const query = { email: req.params.email };

      // Verify token to make sure the user is accessing their own data
      if (req.params.email !== req.decoded.email) {
        return res.status(403).send({ message: 'Forbidden access' });
      }

      try {
        const result = await paymentCollection.find(query).toArray(); // Get payments of specific user
        res.status(200).json(result);
      } catch (error) {
        console.error("Error fetching user payments:", error);
        res.status(500).json({ message: "Server error" });
      }
    });


    app.patch('/payment-data/:id', async (req, res) => {
      const id = req.params.id;
      const updateData = { status: req.body.status };

      const result = await paymentCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updateData }
      );

      if (result.modifiedCount === 0) {
        return res.status(404).send({ message: "Payment data not found or no change made" });
      }

      res.send({ message: "Payment status updated successfully" });
    });


    app.delete("/payments/:id", async (req, res) => {
      const id = req.params.id;
      try {
        const result = await paymentCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Payment not found!" });
        }

        res.status(200).json({ message: "Payment record deleted successfully!" });
      } catch (error) {
        console.error("Error deleting payment:", error);
        res.status(500).json({ message: "Server error" });
      }
    });


    //premium request
    app.post("/premiumRequest", async (req, res) => {
      const { biodataId, name, email } = req.body;

      try {
        const existingRequest = await premiumCollection.findOne({ biodataId });

        if (existingRequest) {
          return res.status(400).json({ message: "Request already sent!" });
        }

        const result = await premiumCollection.insertOne({ biodataId, name, email, status: "pending" });

        res.status(200).json({ message: "Request sent successfully", result });
      } catch (error) {
        console.error("Error processing premium request:", error);
        res.status(500).json({ message: "Server error" });
      }
    })


    // app.get("/premiumRequest", async (req, res) => {
    //   try {
    //     const premiumRequests = await premiumCollection.find().toArray();
    //     res.status(200).json(premiumRequests);
    //   } catch (error) {
    //     console.error("Error fetching premium requests:", error);
    //     res.status(500).json({ message: "Server error" });
    //   }
    // });

    // FIX 1: Fetch PENDING requests from the 'premium' collection
    app.get('/premiumRequest', async (req, res) => {
      try {
        const query = { status: 'pending' };
        const result = await premiumCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        console.error("Error fetching premium requests:", error);
        res.status(500).send({ message: "Failed to fetch requests" });
      }
    });


    // app.patch('/premiumRequest/:id', async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const { status } = req.body;
    //     const query = { _id: new ObjectId(id) };
    //     const updateDoc = {
    //       $set: { status }
    //     };
    //     const result = await premiumCollection.updateOne(query, updateDoc);
    //     res.send(result);
    //   } catch (err) {
    //     console.error("Error updating premium request:", err);
    //     res.status(500).send({ message: "Failed to update premium status" });
    //   }
    // });



    // FIX: Add this PATCH route to handle approving premium requests
    // app.patch('/premiumRequest/:id', async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const filter = { _id: new ObjectId(id) };

    //     // This updates the user's document to mark them as premium
    //     const updatedDoc = {
    //       $set: {
    //         status: 'premium' // Or whatever field you use, e.g., premium: true
    //       }
    //     };

    //     const result = await userCollection.updateOne(filter, updatedDoc);
    //     res.send(result);

    //   } catch (error) {
    //     console.error("Error updating premium status:", error);
    //     res.status(500).send({ message: "Failed to update status" });
    //   }
    // });


    app.patch("/premiumRequest/:id", async (req, res) => {
  const id = req.params.id;
  const { status } = req.body;

  try {
    // Find the premium request by id
    const request = await premiumCollection.findOne({ _id: new ObjectId(id) });

    if (!request) {
      return res.status(404).send({ message: "Premium request not found" });
    }

    // Update premiumCollection status
    const premiumResult = await premiumCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );

    // Update bioCollection status to premium using biodataId
    const bioResult = await bioCollection.updateOne(
      { biodataId: parseInt(request.biodataId) },
      { $set: { status: "premium" } }
    );

    res.send({
      message: "Premium status updated in both collections",
      premiumResult,
      bioResult,
    });

  } catch (error) {
    console.error("Error updating premium status:", error);
    res.status(500).json({ message: "Server error" });
  }
});




    // FIX 2: Update the status within the 'premium' collection
    // app.patch('/premiumRequest/:id', async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const filter = { _id: new ObjectId(id) };
    //     const updatedDoc = {
    //       $set: {
    //         status: 'approved'
    //       }
    //     };
    //     const result = await premiumCollection.updateOne(filter, updatedDoc);
    //     res.send(result);
    //   } catch (error) {
    //     console.error("Error approving premium request:", error);
    //     res.status(500).send({ message: "Failed to approve request" });
    //   }
    // });




    // app.patch('/payment-data/:id', verifyToken, async (req, res) => {
    //   const id = req.params.id;
    //   const updateData = { status: req.body.status };

    //   try {
    //     // Update the status in the payment collection
    //     const paymentResult = await paymentCollection.updateOne(
    //       { _id: new ObjectId(id) },
    //       { $set: updateData }
    //     );

    //     if (paymentResult.modifiedCount === 0) {
    //       return res.status(404).send({ message: "Payment data not found or no change made" });
    //     }

    //     // Update the isPremium status in the bioCollection 
    //     const userEmail = req.body.email;
    //     const bioUpdateResult = await bioCollection.updateOne(
    //       { email: userEmail },
    //       { $set: { isPremium: true } }
    //     );

    //     if (bioUpdateResult.modifiedCount === 0) {
    //       return res.status(404).send({ message: "User not found in bioCollection or no change made" });
    //     }

    //     res.send({ message: "Payment and premium status updated successfully" });
    //   } catch (error) {
    //     console.error("Error updating payment and premium status:", error);
    //     res.status(500).send({ message: "Internal server error" });
    //   }
    // });


    app.patch("/premiumRequest/:id", async (req, res) => {
  const id = req.params.id;
  const { status } = req.body;

  try {
    // Find the premium request by id
    const request = await premiumCollection.findOne({ _id: new ObjectId(id) });

    if (!request) {
      return res.status(404).send({ message: "Premium request not found" });
    }

    // Update premiumCollection status
    const premiumResult = await premiumCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );

    // Update bioCollection status to premium using biodataId
    const bioResult = await bioCollection.updateOne(
      { biodataId: parseInt(request.biodataId) },
      { $set: { status: "premium" } }
    );

    res.send({
      message: "Premium status updated in both collections",
      premiumResult,
      bioResult,
    });

  } catch (error) {
    console.error("Error updating premium status:", error);
    res.status(500).json({ message: "Server error" });
  }
});



    app.delete("/premium/:id", async (req, res) => {
      const { id } = req.params;

      try {
        const result = await premiumCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "User not found!" });
        }

        res.status(200).json({ message: "User deleted successfully" });
      } catch (error) {
        console.error("Error deleting user:", error);
        res.status(500).json({ message: "Server error" });
      }
    });



    //stats or analytics
    app.get('/admin-stats', verifyToken, verifyAdmin, async (req, res) => {
      const users = await userCollection.estimatedDocumentCount();
      const biodatas = await bioCollection.estimatedDocumentCount();
      const premiumPay = await paymentCollection.estimatedDocumentCount();

      const result = await paymentCollection.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: {
              $sum: '$price'
            }
          }
        }
      ]).toArray();
      const revenue = result.length > 0 ? result[0].totalRevenue : 0;

      // Male & Female biodata count 
      const genderStats = await bioCollection.aggregate([
        {
          $group: {
            _id: { $toLower: "$gender" },
            count: { $sum: 1 }
          }
        }
      ]).toArray();

      // Male & Female count 
      let maleCount = 0;
      let femaleCount = 0;

      genderStats.forEach(stat => {
        if (stat._id === "male") {
          maleCount = stat.count;
        } else if (stat._id === "female") {
          femaleCount = stat.count;
        }
      });

      res.send({
        users,
        biodatas,
        premiumPay,
        revenue,
        maleCount,
        femaleCount
      })
    })






    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res) => {
  res.send('Tied4Life is running!')
})

app.listen(port, () => {
  console.log(`Tied4Life listening on port ${port}`)
})