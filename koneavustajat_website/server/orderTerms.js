const crypto = require("crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const fallbackBlocks = require("./orderTermsContent");

module.exports = ({
	pool,
	PdfPrinter,
	sendEmail,
	generateOrderReceipt,
	companyEmail,
	frontendUrl
}) => {
	const fonts = {
		Roboto: {
			normal: path.resolve(__dirname, "../fonts/Roboto/Roboto-Regular.ttf"),
			bold: path.resolve(__dirname, "../fonts/Roboto/Roboto-Bold.ttf"),
			italics: path.resolve(__dirname, "../fonts/Roboto/Roboto-Italic.ttf"),
			bolditalics: path.resolve(__dirname, "../fonts/Roboto/Roboto-BoldItalic.ttf")
		}
	};

	const fields = fallbackBlocks.flatMap((block) => block.items || [block]);
	let sending = false;

	const getCurrent = async (language) => {
		const [rows] = await pool.query(
			`SELECT c.Site_Identifier, c.Content_Text
			FROM content c
			INNER JOIN (
				SELECT Site_Identifier, MAX(Version) AS Version
				FROM content
				WHERE Language = ? AND Status = 'published'
					AND Site_Identifier IN (?)
				GROUP BY Site_Identifier
			) latest ON latest.Site_Identifier = c.Site_Identifier
				AND latest.Version = c.Version
			WHERE c.Language = ? AND c.Status = 'published'
			ORDER BY c.ContentID`,
			[language, fields.map((field) => field.identifier), language]
		);

		const published = new Map(
			rows.map((row) => [row.Site_Identifier, row.Content_Text])
		);
		const Blocks = structuredClone(fallbackBlocks);

		for (const field of Blocks.flatMap((block) => block.items || [block])) {
			const value = published.get(field.identifier);
			const hasTranslation = typeof value === "string" && value.trim();

			field.language = hasTranslation ? language : "fi";
			if (hasTranslation) field.text = value;
		}

		const document = { Language: language, Blocks };

		return {
			...document,
			Version: crypto.createHash("sha256")
				.update(JSON.stringify(document))
				.digest("hex")
		};
	};

	const save = async (connection, orderId, document, user) => {
		await connection.query(
			`INSERT INTO order_terms
				(OrderID, TermsVersion, Language, TermsSnapshot, CustomerName, CustomerEmail)
			VALUES (?, ?, ?, ?, ?, ?)`,
			[
				orderId,
				document.Version,
				document.Language,
				JSON.stringify(document),
				user.Name || "Asiakas",
				user.Email
			]
		);
	};

	const getForOrder = async (orderId, queryable = pool) => {
		const [[row]] = await queryable.query(
			`SELECT t.*, o.ReceiptID, c.UserID
			FROM order_terms t
			INNER JOIN orders o ON o.OrderID = t.OrderID
			INNER JOIN customers c ON c.CustomerID = o.CustomerID
			WHERE t.OrderID = ?`,
			[orderId]
		);

		if (!row) return null;

		return {
			...row,
			Document: typeof row.TermsSnapshot === "string"
				? JSON.parse(row.TermsSnapshot)
				: row.TermsSnapshot
		};
	};

	const createPdf = (record) => new Promise((resolve, reject) => {
		const content = [
			{
				text: `Tilaus / kuittinumero: ${record.ReceiptID}`,
				margin: [0, 0, 0, 5]
			},
			{
				text: `Asiakas: ${record.CustomerName}\nSähköposti: ${record.CustomerEmail}`,
				margin: [0, 0, 0, 5]
			},
			{
				text: `Ehtoversio: ${record.TermsVersion}`,
				fontSize: 8,
				margin: [0, 0, 0, 10]
			},
			{
				text: "Tämän tilauksen tuotteet ja maksut on yksilöity samalla numerolla toimitetussa tilausvahvistuksessa tai kuitissa.",
				margin: [0, 0, 0, 10]
			},
			...record.Document.Blocks.map((block) => {
				if (block.type === "list") {
					return {
						ul: block.items.map((item) => item.text),
						margin: [15, 0, 0, 10]
					};
				}

				if (block.type === "title") {
					return {
						text: block.text,
						fontSize: 18,
						bold: true,
						margin: [0, 10, 0, 12]
					};
				}

				if (block.type === "heading") {
					return {
						text: block.text,
						fontSize: 13,
						bold: true,
						margin: [0, 12, 0, 6],
						...(block.identifier === "terms.withdrawal_form.title"
							? { pageBreak: "before" }
							: {})
					};
				}

				return {
					text: block.text,
					margin: [0, 0, 0, 8]
				};
			})
		];

		try {
			const pdf = new PdfPrinter(fonts).createPdfKitDocument({
				pageSize: "A4",
				pageMargins: [40, 40, 40, 40],
				defaultStyle: {
					font: "Roboto",
					fontSize: 10,
					lineHeight: 1.15
				},
				content
			});

			const chunks = [];
			pdf.on("data", (chunk) => chunks.push(chunk));
			pdf.once("error", reject);
			pdf.once("end", () => resolve(Buffer.concat(chunks)));
			pdf.end();
		} catch (error) {
			reject(error);
		}
	});

	const sendOne = async (orderId) => {
		const connection = await pool.getConnection();
		const lockName = `ka_order_confirmation_${orderId}`;
		let locked = false;

		try {
			const [[lock]] = await connection.query(
				"SELECT GET_LOCK(?, 0) AS Acquired",
				[lockName]
			);

			locked = Number(lock.Acquired) === 1;
			if (!locked) return;

			const [[pending]] = await connection.query(
				`SELECT t.OrderID FROM order_terms t
				INNER JOIN orders o ON o.OrderID = t.OrderID
				WHERE t.OrderID = ? AND t.SentAt IS NULL
					AND (t.ReadyAt IS NOT NULL OR o.PaymentStatus IN ('paid', 'failed'))
					AND (t.RetryAt IS NULL OR t.RetryAt <= NOW())`,
				[orderId]
			);

			if (!pending) return;

			await connection.query(
				`UPDATE order_terms SET
					Attempts = Attempts + 1,
					RetryAt = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
				WHERE OrderID = ?`,
				[orderId]
			);

			const record = await getForOrder(orderId, connection);
			const receipt = await generateOrderReceipt(orderId);
			const termsPdf = await createPdf(record);
			const receiptPdf = await fs.readFile(receipt.receiptPath);

			const text = [
				`Hei ${record.CustomerName},`,
				`Tilauksesi ${record.ReceiptID} on tallennettu.`,
				"Liitteinä ovat tilausvahvistus/kuitti sekä tähän tilaukseen sovellettavat ehdot, takuutiedot ja peruuttamislomake.",
				`Ehtoversio: ${record.TermsVersion}`,
				"Maksutilanne on merkitty liitteenä olevaan tilausvahvistukseen/kuittiin. Maksamaton tilausvahvistus ei ole tosite maksusta.",
				`Ajantasaiset tilaustiedot: ${new URL("/profile", frontendUrl).href}`,
				`Yhteydenotot: ${new URL("/contact", frontendUrl).href}`
			].join("\n\n");

			const info = await sendEmail(
				companyEmail,
				record.CustomerEmail,
				`KoneAvustajat – tilaus ${record.ReceiptID}`,
				text,
				"",
				record.UserID,
				[
					{
						filename: `tilaus_${record.ReceiptID}.pdf`,
						content: receiptPdf,
						contentType: "application/pdf"
					},
					{
						filename: `ehdot_${record.ReceiptID}.pdf`,
						content: termsPdf,
						contentType: "application/pdf"
					}
				]
			);

			if (!info.accepted?.length || info.rejected?.length) {
				throw new Error("SMTP did not accept the confirmation recipient");
			}

			await connection.query(
				`UPDATE order_terms SET
					SentAt = NOW(), RetryAt = NULL, LastError = NULL
				WHERE OrderID = ?`,
				[orderId]
			);
		} catch (error) {
			if (locked) {
				await connection.query(
					`UPDATE order_terms SET
						LastError = ?,
						RetryAt = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
					WHERE OrderID = ? AND SentAt IS NULL`,
					[String(error.message || error).slice(0, 2000), orderId]
				).catch(() => {});
			}

			throw error;
		} finally {
			try {
				if (locked) {
					await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
				}
				connection.release();
			} catch {
				connection.destroy();
			}
		}
	};

	const sendPending = async () => {
		if (sending) return;
		sending = true;

		try {
			const [rows] = await pool.query(
				`SELECT t.OrderID FROM order_terms t
				INNER JOIN orders o ON o.OrderID = t.OrderID
				WHERE t.SentAt IS NULL
					AND (t.ReadyAt IS NOT NULL OR o.PaymentStatus IN ('paid', 'failed'))
					AND (t.RetryAt IS NULL OR t.RetryAt <= NOW())
				ORDER BY t.AcceptedAt LIMIT 10`
			);

			for (const row of rows) {
				try {
					await sendOne(row.OrderID);
				} catch (error) {
					console.error(
						`Order confirmation ${row.OrderID} failed:`,
						error.message
					);
				}
			}
		} finally {
			sending = false;
		}
	};

	return { getCurrent, save, getForOrder, createPdf, sendPending };
};