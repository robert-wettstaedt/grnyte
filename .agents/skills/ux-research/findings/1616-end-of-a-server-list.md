# The end of a list that reads more from the server (January 2027, #1616)

- While content loads, a system progress indicator shows it and people can go on with the rest
  ([Apple: Loading](https://developer.apple.com/design/human-interface-guidelines/loading)). A spinner has no label,
  and a process that stalls
  [says what the problem is and what to do](https://developer.apple.com/design/human-interface-guidelines/progress-indicators).
- [Material 3](https://m3.material.io/components/progress-indicators/guidelines): no indicator under 200 ms, a loading
  indicator up to 5 s. A circular one can sit in the button whose action runs, and for more items it stands where they
  will appear.
- A "Load more" button avoids a false end and keeps the end of the page reachable
  ([NN/g](https://www.nngroup.com/articles/infinite-scrolling-tips/), about the web).
- An error says plainly what is wrong and how to go on, and keeps what the person has
  ([NN/g](https://www.nngroup.com/articles/error-message-guidelines/), about the web).
- Not found: guidance of Apple or Material for the end of a list without a connection.
