import { useEffect, useMemo, useState } from 'react'
import './App.css'

const PAGE_SIZE = 9

function App() {
	const [quotes, setQuotes] = useState([])
	const [page, setPage] = useState(1)
	const [pageInfo, setPageInfo] = useState({ totalPages: 1, totalItems: 0 })
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [featuredId, setFeaturedId] = useState(null)

	useEffect(() => {
		const controller = new AbortController()

		async function loadQuotes() {
			try {
				setLoading(true)
				setError('')

				const response = await fetch(
					`https://api.freeapi.app/api/v1/public/quotes?page=${page}&limit=${PAGE_SIZE}`,
					{ signal: controller.signal }
				)

				if (!response.ok) {
					throw new Error('Unable to load quotes right now.')
				}

				const payload = await response.json()
				const quoteList = payload?.data?.data ?? []
				const meta = payload?.data ?? {}

				setQuotes(quoteList)
				setPageInfo({
					totalPages: meta.totalPages ?? 1,
					totalItems: meta.totalItems ?? quoteList.length,
				})
				setFeaturedId((currentFeaturedId) => currentFeaturedId ?? quoteList[0]?.id ?? null)
			} catch (requestError) {
				if (requestError.name !== 'AbortError') {
					setError('Quotes could not be loaded. Please try again in a moment.')
				}
			} finally {
				if (!controller.signal.aborted) {
					setLoading(false)
				}
			}
		}

		loadQuotes()

		return () => controller.abort()
	}, [page])

	const featuredQuote = useMemo(
		() => quotes.find((quote) => quote.id === featuredId) ?? quotes[0] ?? null,
		[quotes, featuredId]
	)

	const visibleQuotes = useMemo(() => quotes.filter((quote) => quote.id !== featuredQuote?.id), [quotes, featuredQuote])

	const handlePreviousPage = () => setPage((currentPage) => Math.max(1, currentPage - 1))
	const handleNextPage = () => setPage((currentPage) => Math.min(pageInfo.totalPages, currentPage + 1))
	const handleShuffle = () => {
		if (quotes.length > 0) {
			const randomQuote = quotes[Math.floor(Math.random() * quotes.length)]
			setFeaturedId(randomQuote.id)
		}
	}

	return (
		<main className="app-shell">
			<section className="hero">
				<div className="hero-copy">
					<p className="eyebrow">Quotes API</p>
					<h1>Browse a curated wall of quotes that feels calm, readable, and quick to scan.</h1>
					<p className="lede">
						Pulling live data from the Free API quotes endpoint with pagination, a featured quote, and a responsive card grid.
					</p>
					<div className="hero-actions">
						<button type="button" className="primary-action" onClick={handleShuffle} disabled={!quotes.length || loading}>
							Surprise me
						</button>
						<div className="stats">
							<span>{pageInfo.totalItems} quotes</span>
							<span>Page {page} of {pageInfo.totalPages}</span>
						</div>
					</div>
				</div>

				<aside className="feature-panel">
					{loading ? (
						<div className="skeleton-card">
							<span className="skeleton-line short" />
							<span className="skeleton-line long" />
							<span className="skeleton-line long" />
							<span className="skeleton-line medium" />
						</div>
					) : error ? (
						<p className="error-state">{error}</p>
					) : featuredQuote ? (
						<article className="featured-quote">
							<p className="quote-mark">“</p>
							<blockquote>{featuredQuote.content}</blockquote>
							<footer>
								<strong>{featuredQuote.author}</strong>
								<span>{featuredQuote.tags?.length ? featuredQuote.tags.join(' • ') : 'Untitled reflection'}</span>
							</footer>
						</article>
					) : (
						<p className="error-state">No quotes available.</p>
					)}
				</aside>
			</section>

			<section className="controls">
				<button type="button" onClick={handlePreviousPage} disabled={loading || page === 1}>
					Previous
				</button>
				<button type="button" onClick={handleNextPage} disabled={loading || page >= pageInfo.totalPages}>
					Next
				</button>
			</section>

			<section className="quotes-grid" aria-live="polite">
				{!loading && !error && visibleQuotes.map((quote) => (
					<article className="quote-card" key={quote.id}>
						<p className="quote-content">{quote.content}</p>
						<div className="quote-footer">
							<span className="author">{quote.author}</span>
							<span className="length">{quote.length} chars</span>
						</div>
						{quote.tags?.length ? (
							<div className="tag-list">
								{quote.tags.slice(0, 3).map((tag) => (
									<span key={tag}>{tag}</span>
								))}
							</div>
						) : null}
					</article>
				))}

				{!loading && !error && visibleQuotes.length === 0 && (
					<div className="empty-state">No additional quotes on this page.</div>
				)}
			</section>
		</main>
	)
}

export default App
