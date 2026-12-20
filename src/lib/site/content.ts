import type { FeatureSlug } from './pages';

interface Faq { q: string; a: string }
interface FeaturePage { name: string; nav: string; h1: string; intro: string; bullets: string[]; faq: Faq }
interface Content {
	nav: { features: string; pricing: string; login: string; start: string; lang: string };
	home: {
		title: string; description: string; h1: string; lead: string; cta: string; cta2: string; note: string;
		stepsTitle: string; steps: { t: string; d: string }[];
		featuresTitle: string; features: { t: string; d: string }[];
		forTitle: string; faqTitle: string; faq: Faq[]; finalTitle: string; finalText: string;
		mock: { title: string; item1: string; item2: string; total: string; cash: string; qr: string; credit: string };
	};
	pricing: {
		title: string; description: string; h1: string; lead: string; trial: string; per: string; months6: string; months12: string;
		lifetime: string; lifetimeNote: string; best: string; include: string[]; choose: string; faqTitle: string; faq: Faq[];
	};
	types: Record<FeatureSlug, FeaturePage>;
	footer: { tagline: string; product: string; business: string; rights: string; contact: string };
}

export const content: Record<'en' | 'ne', Content> = {
	en: {
		nav: { features: 'For your business', pricing: 'Pricing', login: 'Log in', start: 'Start free', lang: 'नेपाली' },
		home: {
			title: 'Billing, Udhaar & Stock App for Nepali Shops | shaujidotcom',
			description: 'Make bills in 3 taps, keep your udhaar (credit) book and see daily sales, even without internet. Made for general stores, clothes shops, beauty parlours and gyms in Nepal. 1 month free.',
			h1: 'Simple billing, udhaar and stock app for Nepali shops',
			lead: 'Make a bill in 3 taps, keep your udhaar (credit) book, show your eSewa or Fonepay QR and see today’s sales. It keeps working when the internet goes off.',
			cta: 'Start free for 1 month', cta2: 'See pricing', note: 'No card needed. Prices in NPR.',
			stepsTitle: 'Start selling in 5 minutes',
			steps: [
				{ t: 'Create your account', d: 'Sign up with your email and confirm it with a 6-digit code.' },
				{ t: 'Set up your shop', d: 'Choose your shop type. We prepare the screens for you. Stock is optional.' },
				{ t: 'Make your first bill', d: 'Tap items, choose Cash, QR or Credit. The bill is ready to print.' }
			],
			featuresTitle: 'Everything a small shop needs, nothing it does not',
			features: [
				{ t: 'Bills in 3 taps', d: 'Pick items, choose Cash, QR or Credit, done. Print or save as PDF.' },
				{ t: 'Udhaar (credit) book', d: 'See who owes how much, record payments, send a WhatsApp reminder.' },
				{ t: 'Works offline', d: 'No internet? Keep billing. Everything syncs when you are back online.' },
				{ t: 'eSewa, Fonepay and bank QR', d: 'Save your QR codes once and show them full screen at the counter.' },
				{ t: 'Optional stock control', d: 'Turn it on if you want. Low-stock alerts when items run out.' },
				{ t: 'Daily sales report', d: 'Cash, QR and credit totals for today, any day, in Nepal time.' },
				{ t: 'Staff accounts', d: 'Add cashiers and managers. Staff cannot see your cost prices or profit.' },
				{ t: 'Made for Nepal', d: 'NPR with lakh grouping, 13% VAT option, PAN on the bill, Nepali language.' }
			],
			forTitle: 'Made for your kind of business',
			faqTitle: 'Questions shopkeepers ask',
			faq: [
				{ q: 'Does it work without internet?', a: 'Yes. You can make bills, add customers and record udhaar payments offline. Everything is saved on your phone or computer and sent to the server automatically when the internet returns.' },
				{ q: 'How much does it cost?', a: 'The first month is free. After that it is Rs 649 for 6 months or Rs 1,050 for 12 months. There is one price per shop and your staff are included.' },
				{ q: 'Is my shop data safe?', a: 'Passwords are protected with strong hashing, sign-in sessions expire, and staff only see what their role allows. You can export your records at any time, even after your plan ends.' },
				{ q: 'Can my staff use it too?', a: 'Yes. Invite cashiers or managers by email. Cashiers can sell and add customers, but cannot see your cost price, reports or settings.' },
				{ q: 'Can I print bills?', a: 'Yes. Print on A4 or on an 80mm receipt printer, or save the bill as a PDF from the print screen.' }
			],
			finalTitle: 'Ready to leave the paper khata behind?', finalText: 'Try it free for one month. Set up takes about five minutes.',
			mock: { title: 'New sale', item1: 'Rice 1 kg × 2.5', item2: 'Sugar 1 kg × 1', total: 'Total', cash: 'Cash', qr: 'QR', credit: 'Credit' }
		},
		pricing: {
			title: 'Pricing | shaujidotcom', description: 'Simple pricing in NPR for Nepali shops. First month free, then Rs 649 for 6 months or Rs 1,050 for 12 months. Staff accounts included.',
			h1: 'Simple pricing in NPR', lead: 'One price per shop. Your staff are included. Start with a free month.',
			trial: 'Free for 1 month', per: 'per shop', months6: '6 months', months12: '12 months', lifetime: 'Lifetime', lifetimeNote: 'Launch offer, for a limited time only',
			best: 'Best value', include: ['Unlimited bills and customers', 'Udhaar book and reminders', 'Works offline', 'Staff accounts', 'QR payments display', 'Print and PDF bills', 'WhatsApp support'],
			choose: 'Start free', faqTitle: 'Pricing questions',
			faq: [
				{ q: 'What happens after the free month?', a: 'Choose a plan to keep creating bills. If you do nothing, your data stays safe and you can still view and export it, but you cannot add new records.' },
				{ q: 'How do I pay?', a: 'Pay with eSewa, Fonepay or bank transfer using our QR code, then send us the transaction ID inside the app. We confirm it and extend your plan.' },
				{ q: 'What does lifetime mean?', a: 'A one-time payment with no renewals for as long as shaujidotcom runs. It is a limited launch offer and is shown here only while it is available.' }
			]
		},
		types: {
			'general-store': {
				name: 'General Store', nav: 'General store / Kirana', h1: 'Billing and udhaar app for general stores (kirana pasal)',
				intro: 'Sell by the kilo or by the piece, keep a clear udhaar khata for every regular customer and always know what is left on the shelf.',
				bullets: ['Sell by kg, gram, litre, packet or piece, including 0.5 kg', 'Scan barcodes or tap your most-sold items', 'Udhaar book with credit limits for each customer', 'Low-stock alerts so you reorder in time'],
				faq: { q: 'Can I sell half a kilo?', a: 'Yes. Quantities can have up to three decimals, so 0.5 kg or 0.25 litre works and the price is calculated exactly.' }
			},
			'clothes-store': {
				name: 'Clothes Store', nav: 'Clothes store', h1: 'Billing and stock app for clothes shops',
				intro: 'Make fast bills at the counter, track what is in stock and give discounts without a calculator.',
				bullets: ['Quick bills with item-wise or whole-bill discount', 'Know how many pieces are left of each item', 'Udhaar for regular customers and festival season buyers', 'Print a clean bill or send it as a PDF'],
				faq: { q: 'Can I give a discount on the whole bill?', a: 'Yes. Enter the discount amount once and VAT, if you use it, is calculated after the discount.' }
			},
			'beauty-parlour': {
				name: 'Beauty Parlour', nav: 'Beauty parlour', h1: 'Billing app for beauty parlours and salons',
				intro: 'Bill haircuts, facials and packages in a few taps. No stock to manage unless you sell products.',
				bullets: ['A simple list of your services with prices', 'Take advance or part payment and keep the rest as credit', 'Customer list with phone numbers for reminders', 'Daily income by cash, eSewa and Fonepay'],
				faq: { q: 'Do I have to manage stock?', a: 'No. Stock is optional. Turn it on only if you also sell products such as creams or shampoo.' }
			},
			gym: {
				name: 'Gym', nav: 'Gym / fitness', h1: 'Billing app for gyms and fitness centres',
				intro: 'Record monthly fees, keep track of who has not paid and see your daily collection in one place.',
				bullets: ['Create membership items like 1 month, 3 months or day pass', 'See members with unpaid fees and send a WhatsApp reminder', 'Collect fees by cash or QR and print a receipt', 'Staff accounts for your front desk'],
				faq: { q: 'Can I track members who owe fees?', a: 'Yes. Add each member as a customer. Unpaid fees appear in the udhaar book so you can see and remind them.' }
			}
		},
		footer: { tagline: 'Billing, udhaar and stock for Nepali shops.', product: 'Product', business: 'For your business', rights: 'All rights reserved.', contact: 'Chat with us on WhatsApp' }
	},
	ne: {
		nav: { features: 'तपाईंको व्यवसाय', pricing: 'मूल्य', login: 'लगइन', start: 'निःशुल्क सुरु गर्नुहोस्', lang: 'English' },
		home: {
			title: 'नेपाली पसलका लागि बिल, उधारो र स्टक एप | shaujidotcom',
			description: '३ ट्यापमा बिल बनाउनुहोस्, उधारो खाता राख्नुहोस् र दैनिक बिक्री हेर्नुहोस्, इन्टरनेट नभए पनि। नेपालका किराना पसल, कपडा पसल, पार्लर र जिमका लागि। १ महिना निःशुल्क।',
			h1: 'नेपाली पसलका लागि सजिलो बिल, उधारो र स्टक एप',
			lead: '३ ट्यापमा बिल बनाउनुहोस्, उधारो खाता राख्नुहोस्, eSewa वा Fonepay QR देखाउनुहोस् र आजको बिक्री हेर्नुहोस्। इन्टरनेट गए पनि चलिरहन्छ।',
			cta: '१ महिना निःशुल्क सुरु गर्नुहोस्', cta2: 'मूल्य हेर्नुहोस्', note: 'कार्ड चाहिँदैन। मूल्य नेपाली रुपैयाँमा।',
			stepsTitle: '५ मिनेटमा बिक्री सुरु गर्नुहोस्',
			steps: [
				{ t: 'खाता बनाउनुहोस्', d: 'इमेलले साइन अप गरी ६ अंकको कोडले पुष्टि गर्नुहोस्।' },
				{ t: 'आफ्नो पसल सेटअप गर्नुहोस्', d: 'पसलको प्रकार छान्नुहोस्। बाँकी हामी तयार पार्छौं। स्टक राख्ने वा नराख्ने तपाईंको रोजाइ।' },
				{ t: 'पहिलो बिल बनाउनुहोस्', d: 'सामानमा ट्याप गर्नुहोस्, नगद, QR वा उधारो छान्नुहोस्। बिल प्रिन्ट गर्न तयार।' }
			],
			featuresTitle: 'सानो पसललाई चाहिने सबै, नचाहिने केही छैन',
			features: [
				{ t: '३ ट्यापमा बिल', d: 'सामान छान्नुहोस्, नगद, QR वा उधारो छान्नुहोस्, सकियो। प्रिन्ट वा PDF।' },
				{ t: 'उधारो खाता', d: 'कसले कति तिर्न बाँकी छ हेर्नुहोस्, भुक्तानी लेख्नुहोस्, WhatsApp रिमाइन्डर पठाउनुहोस्।' },
				{ t: 'इन्टरनेट बिना पनि चल्छ', d: 'इन्टरनेट छैन? बिल बनाइरहनुहोस्। इन्टरनेट आएपछि सबै आफैं सिंक हुन्छ।' },
				{ t: 'eSewa, Fonepay र बैंक QR', d: 'QR एक पटक राख्नुहोस् र काउन्टरमा पूरा स्क्रिनमा देखाउनुहोस्।' },
				{ t: 'आवश्यक परे स्टक व्यवस्थापन', d: 'चाहेमा मात्र खोल्नुहोस्। सामान सकिन लागेमा सूचना।' },
				{ t: 'दैनिक बिक्री रिपोर्ट', d: 'नेपाली समयमा आज वा कुनै पनि दिनको नगद, QR र उधारो जोड।' },
				{ t: 'कर्मचारी खाता', d: 'क्यासियर र म्यानेजर थप्नुहोस्। कर्मचारीले तपाईंको लागत मूल्य र नाफा देख्दैनन्।' },
				{ t: 'नेपालका लागि बनेको', d: 'लाख/करोड गणना सहितको रुपैयाँ, १३% भ्याट विकल्प, बिलमा प्यान, नेपाली भाषा।' }
			],
			forTitle: 'तपाईंको व्यवसायका लागि बनेको',
			faqTitle: 'पसलेहरूले सोध्ने प्रश्न',
			faq: [
				{ q: 'इन्टरनेट बिना चल्छ?', a: 'चल्छ। इन्टरनेट नभए पनि बिल बनाउन, ग्राहक थप्न र उधारो भुक्तानी लेख्न सकिन्छ। सबै तपाईंको फोन वा कम्प्युटरमा सुरक्षित हुन्छ र इन्टरनेट आएपछि आफैं सर्भरमा पठाइन्छ।' },
				{ q: 'कति पर्छ?', a: 'पहिलो महिना निःशुल्क। त्यसपछि ६ महिनाको रु ६४९ वा १२ महिनाको रु १,०५०। पसल अनुसार एउटै मूल्य हो र कर्मचारी समावेश छन्।' },
				{ q: 'मेरो पसलको डेटा सुरक्षित छ?', a: 'पासवर्ड बलियो तरिकाले सुरक्षित गरिन्छ, लगइन सत्र समयसीमा सहित हुन्छ, र कर्मचारीले भूमिकाले दिएको कुरा मात्र देख्छन्। प्लान सकिए पनि तपाईं आफ्नो रेकर्ड निर्यात गर्न सक्नुहुन्छ।' },
				{ q: 'मेरा कर्मचारीले पनि चलाउन सक्छन्?', a: 'सक्छन्। इमेलबाट क्यासियर वा म्यानेजरलाई निम्तो पठाउनुहोस्। क्यासियरले बिक्री र ग्राहक थप्न सक्छन्, तर लागत मूल्य, रिपोर्ट र सेटिङ देख्दैनन्।' },
				{ q: 'बिल प्रिन्ट गर्न मिल्छ?', a: 'मिल्छ। A4 वा ८०mm रिसिट प्रिन्टरमा प्रिन्ट गर्नुहोस्, वा प्रिन्ट स्क्रिनबाट PDF बनाउनुहोस्।' }
			],
			finalTitle: 'कागजको खाता छोड्न तयार हुनुहुन्छ?', finalText: 'एक महिना निःशुल्क प्रयोग गर्नुहोस्। सेटअप गर्न करिब पाँच मिनेट लाग्छ।',
			mock: { title: 'नयाँ बिक्री', item1: 'चामल १ केजी × २.५', item2: 'चिनी १ केजी × १', total: 'जम्मा', cash: 'नगद', qr: 'QR', credit: 'उधारो' }
		},
		pricing: {
			title: 'मूल्य | shaujidotcom', description: 'नेपाली पसलका लागि सजिलो मूल्य। पहिलो महिना निःशुल्क, त्यसपछि ६ महिनाको रु ६४९ वा १२ महिनाको रु १,०५०। कर्मचारी खाता समावेश।',
			h1: 'नेपाली रुपैयाँमा सजिलो मूल्य', lead: 'पसल अनुसार एउटै मूल्य। कर्मचारी समावेश। एक महिना निःशुल्कबाट सुरु गर्नुहोस्।',
			trial: '१ महिना निःशुल्क', per: 'प्रति पसल', months6: '६ महिना', months12: '१२ महिना', lifetime: 'आजीवन', lifetimeNote: 'सीमित समयको सुरुवाती प्रस्ताव',
			best: 'सबैभन्दा सस्तो', include: ['असीमित बिल र ग्राहक', 'उधारो खाता र रिमाइन्डर', 'इन्टरनेट बिना पनि चल्छ', 'कर्मचारी खाता', 'QR भुक्तानी देखाउने', 'प्रिन्ट र PDF बिल', 'WhatsApp सहयोग'],
			choose: 'निःशुल्क सुरु गर्नुहोस्', faqTitle: 'मूल्यसम्बन्धी प्रश्न',
			faq: [
				{ q: 'निःशुल्क महिना सकिएपछि के हुन्छ?', a: 'बिल बनाइरहन प्लान छान्नुहोस्। केही नगरे पनि तपाईंको डेटा सुरक्षित रहन्छ र हेर्न र निर्यात गर्न सकिन्छ, तर नयाँ रेकर्ड थप्न मिल्दैन।' },
				{ q: 'भुक्तानी कसरी गर्ने?', a: 'हाम्रो QR प्रयोग गरी eSewa, Fonepay वा बैंकबाट तिर्नुहोस्, अनि एप भित्रै कारोबार आईडी पठाउनुहोस्। हामी पुष्टि गरी तपाईंको प्लान थप्छौं।' },
				{ q: 'आजीवन भनेको के हो?', a: 'एक पटक मात्र भुक्तानी, नवीकरण नचाहिने, shaujidotcom चलेसम्म। यो सीमित समयको सुरुवाती प्रस्ताव हो र उपलब्ध हुँदासम्म मात्र यहाँ देखिन्छ।' }
			]
		},
		types: {
			'general-store': {
				name: 'किराना पसल', nav: 'किराना / जनरल स्टोर', h1: 'किराना पसलका लागि बिल र उधारो एप',
				intro: 'केजी वा गोटाले बेच्नुहोस्, नियमित ग्राहकको उधारो खाता स्पष्ट राख्नुहोस् र सेल्फमा कति बाँकी छ सधैं थाहा पाउनुहोस्।',
				bullets: ['केजी, ग्राम, लिटर, प्याकेट वा गोटाले बिक्री, ०.५ केजी पनि', 'बारकोड स्क्यान वा धेरै बिक्री हुने सामानमा ट्याप', 'प्रत्येक ग्राहकको उधारो सीमा सहित उधारो खाता', 'समयमै अर्डर गर्न सामान सकिन लागेको सूचना'],
				faq: { q: 'आधा केजी बेच्न मिल्छ?', a: 'मिल्छ। परिमाणमा तीन दशमलवसम्म हुन सक्छ, त्यसैले ०.५ केजी वा ०.२५ लिटर चल्छ र मूल्य ठ्याक्कै गणना हुन्छ।' }
			},
			'clothes-store': {
				name: 'कपडा पसल', nav: 'कपडा पसल', h1: 'कपडा पसलका लागि बिल र स्टक एप',
				intro: 'काउन्टरमा छिटो बिल बनाउनुहोस्, स्टकमा कति छ ट्र्याक गर्नुहोस् र क्याल्कुलेटर बिना छुट दिनुहोस्।',
				bullets: ['सामान अनुसार वा पूरा बिलमा छुट सहित छिटो बिल', 'प्रत्येक सामानको कति गोटा बाँकी छ थाहा पाउनुहोस्', 'नियमित र चाडपर्वका ग्राहकका लागि उधारो', 'सफा बिल प्रिन्ट वा PDF पठाउनुहोस्'],
				faq: { q: 'पूरा बिलमा छुट दिन मिल्छ?', a: 'मिल्छ। छुटको रकम एक पटक हाल्नुहोस्, भ्याट प्रयोग गर्नुहुन्छ भने छुटपछि गणना हुन्छ।' }
			},
			'beauty-parlour': {
				name: 'ब्युटी पार्लर', nav: 'ब्युटी पार्लर', h1: 'ब्युटी पार्लर र सैलुनका लागि बिल एप',
				intro: 'कपाल काट्ने, फेसियल र प्याकेजको बिल थोरै ट्यापमा बनाउनुहोस्। सामान नबेच्ने भए स्टक चलाउनु पर्दैन।',
				bullets: ['सेवा र मूल्यको सजिलो सूची', 'अग्रिम वा आंशिक भुक्तानी लिई बाँकी उधारो राख्नुहोस्', 'रिमाइन्डरका लागि फोन नम्बर सहितको ग्राहक सूची', 'नगद, eSewa र Fonepay अनुसार दैनिक आम्दानी'],
				faq: { q: 'स्टक व्यवस्थापन गर्नैपर्छ?', a: 'पर्दैन। स्टक वैकल्पिक हो। क्रिम वा सम्पू जस्ता सामान पनि बेच्नुहुन्छ भने मात्र खोल्नुहोस्।' }
			},
			gym: {
				name: 'जिम', nav: 'जिम / फिटनेस', h1: 'जिम र फिटनेस सेन्टरका लागि बिल एप',
				intro: 'मासिक शुल्क लेख्नुहोस्, कसले तिरेको छैन हेर्नुहोस् र दैनिक संकलन एकै ठाउँमा हेर्नुहोस्।',
				bullets: ['१ महिना, ३ महिना वा डे पास जस्ता सदस्यता बनाउनुहोस्', 'शुल्क बाँकी सदस्य हेरी WhatsApp रिमाइन्डर पठाउनुहोस्', 'नगद वा QR बाट शुल्क लिई रसिद प्रिन्ट गर्नुहोस्', 'फ्रन्ट डेस्कका लागि कर्मचारी खाता'],
				faq: { q: 'शुल्क बाँकी सदस्य ट्र्याक गर्न मिल्छ?', a: 'मिल्छ। प्रत्येक सदस्यलाई ग्राहकका रूपमा थप्नुहोस्। नतिरेको शुल्क उधारो खातामा देखिन्छ, जहाँबाट हेरेर रिमाइन्ड गर्न सकिन्छ।' }
			}
		},
		footer: { tagline: 'नेपाली पसलका लागि बिल, उधारो र स्टक।', product: 'उत्पादन', business: 'तपाईंको व्यवसाय', rights: 'सर्वाधिकार सुरक्षित।', contact: 'WhatsApp मा कुरा गर्नुहोस्' }
	}
};
