import { useEffect, useState, type ComponentType } from "react";
import { useQuery } from "@tanstack/react-query";
import toast, { Toaster } from "react-hot-toast";
import ReactPaginateModule, { type ReactPaginateProps } from "react-paginate";
import css from "./App.module.css";
import SearchBar from "../SearchBar/SearchBar";
import MovieGrid from "../MovieGrid/MovieGrid";
import Loader from "../Loader/Loader";
import ErrorMessage from "../ErrorMessage/ErrorMessage";
import MovieModal from "../MovieModal/MovieModal";
import { fetchMovies } from "../../services/movieService";
import type { Movie } from "../../types/movie";

// react-paginate is a CommonJS package: Vite 8 returns its whole module object
// as the default import, so the component itself is in the "default" property
const ReactPaginate = (
  ReactPaginateModule as unknown as {
    default: ComponentType<ReactPaginateProps>;
  }
).default;

export default function App() {
  const [query, setQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  const { data, dataUpdatedAt, isLoading, isError, isSuccess, refetch } =
    useQuery({
      queryKey: ["movies", query, page],
      queryFn: () => fetchMovies({ query, page }),
      enabled: query !== "",
      // Keep the current movies while switching pages, but not between searches
      placeholderData: (previousData, previousQuery) =>
        previousQuery?.queryKey[1] === query ? previousData : undefined,
    });

  const movies = data?.results ?? [];
  const totalPages = data?.total_pages ?? 0;

  // dataUpdatedAt repeats the message when the same search is submitted again
  useEffect(() => {
    if (isSuccess && data.results.length === 0) {
      toast.error("No movies found for your request.");
    }
  }, [isSuccess, data, dataUpdatedAt]);

  const handleSearch = (newQuery: string) => {
    // The same query key does not trigger a new request on its own
    if (newQuery === query && page === 1) {
      refetch();
      return;
    }

    setQuery(newQuery);
    setPage(1);
  };

  const handleSelect = (movie: Movie) => {
    setSelectedMovie(movie);
  };

  const handleCloseModal = () => {
    setSelectedMovie(null);
  };

  return (
    <div className={css.app}>
      <SearchBar onSubmit={handleSearch} />
      {totalPages > 1 && (
        <ReactPaginate
          pageCount={totalPages}
          pageRangeDisplayed={5}
          marginPagesDisplayed={1}
          onPageChange={({ selected }) => setPage(selected + 1)}
          forcePage={page - 1}
          containerClassName={css.pagination}
          activeClassName={css.active}
          nextLabel="→"
          previousLabel="←"
        />
      )}
      {isLoading && <Loader />}
      {isError && <ErrorMessage />}
      {!isError && movies.length > 0 && (
        <MovieGrid movies={movies} onSelect={handleSelect} />
      )}
      {selectedMovie && (
        <MovieModal movie={selectedMovie} onClose={handleCloseModal} />
      )}
      <Toaster position="top-center" />
    </div>
  );
}
